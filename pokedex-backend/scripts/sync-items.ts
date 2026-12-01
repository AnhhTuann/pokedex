import 'dotenv/config';
import { Prisma, PrismaClient } from '@prisma/client';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import sharp from 'sharp';
import { databaseTarget, hash, requireReviewedPlan, writePlan } from './data-safety.js';
import {
  applyItems, buildItemCandidates, itemRevision, itemSnapshotHashes, pinnedItemSprite, spriteRevision, verifyItem,
  type ItemCandidate, type ItemReportRow,
} from './item-sync-core.js';

const prisma = new PrismaClient();
const kind = 'item-incremental-v2';

async function fetchSource(url: string) {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(10000), redirect: 'error' });
      if (response.ok || response.status === 404) return response;
      await response.body?.cancel();
      throw new Error('Source HTTP ' + response.status);
    } catch (error) {
      if (attempt === 2) throw error;
      await setTimeout(400 * 2 ** attempt);
    }
  }
}

async function validImage(bytes: Buffer, format: 'webp' | 'png') {
  try {
    const decoder = sharp(bytes, { limitInputPixels: 1_048_576, failOn: 'warning' });
    const size = await decoder.metadata();
    if (size.format !== format || !size.width || !size.height) return false;
    await decoder.raw().toBuffer();
    return true;
  } catch {
    return false;
  }
}

async function artwork(name: string, apiSprite: string | null): Promise<NonNullable<ItemReportRow['artwork']>> {
  const path = 'images/items/' + name + '.webp';
  const local = await readFile(join('public', path)).then(async bytes => await validImage(bytes, 'webp') ? 'valid' as const : 'invalid' as const)
    .catch(error => {
      if (error.code === 'ENOENT') return 'missing' as const;
      throw error;
    });
  const source = pinnedItemSprite(apiSprite);
  let remote: NonNullable<ItemReportRow['artwork']>['remote'] = 'unlisted';
  if (source) {
    const response = await fetchSource(source);
    if (response.status === 404) remote = 'missing';
    else {
      const bytes = Buffer.from(await response.arrayBuffer());
      remote = bytes.length <= 1024 * 1024 && await validImage(bytes, 'png') ? 'valid' : 'invalid';
    }
  }
  return { local, remote, source, chosen: local === 'valid' ? '/' + path : remote === 'valid' ? source : null };
}

const pocketRequests = new Map<string, Promise<string | undefined>>();
function getPocket(category: string) {
  if (!pocketRequests.has(category)) {
    const request = fetchSource('https://pokeapi.co/api/v2/item-category/' + category + '/').then(async response => {
      if (!response.ok) throw new Error('Item category not available from API');
      const payload = await response.json();
      if (payload.name !== category) throw new Error('Item category identity mismatch');
      return payload.pocket?.name as string | undefined;
    }).catch(error => {
      pocketRequests.delete(category);
      throw error;
    });
    pocketRequests.set(category, request);
  }
  return pocketRequests.get(category)!;
}

async function inspect(candidate: ItemCandidate): Promise<ItemReportRow> {
  try {
    const response = await fetchSource('https://pokeapi.co/api/v2/item/' + candidate.sourceId + '/');
    if (!response.ok) return { ...candidate, status: 'failed', reason: 'Item API has no record for the source ID' };
    const live = await response.json();
    const verification = verifyItem(candidate, live, await getPocket(candidate.category));
    const assets = await artwork(candidate.name, verification.apiSprite);
    if (verification.metadataConflict) return { ...candidate, verification, artwork: assets, status: 'conflict', reason: 'Category or pocket differs' };
    if (!candidate.scope?.supported) return { ...candidate, verification, artwork: assets, status: 'held', reason: 'Unverified scope or transfer-only display item' };
    if (!verification.officialName || !verification.fields.flavorText) {
      return { ...candidate, verification, artwork: assets, status: 'held', reason: 'Missing official English name or scoped text' };
    }
    return { ...candidate, verification, artwork: assets, status: 'verified' };
  } catch (error) {
    return { ...candidate, status: 'failed', reason: error instanceof Error ? error.message : 'Item verification failed' };
  }
}

async function main() {
  const args = process.argv.slice(2);
  if (args[0] === '--apply') {
    const [, file, digest] = args;
    if (!file || !digest || args.length !== 3) throw new Error('Usage: data:items -- --apply <plan.json> <sha256>');
    const document = await readFile(file, 'utf8');
    const plan = JSON.parse(document);
    requireReviewedPlan(document, digest, plan.target);
    if (plan.kind !== kind || plan.revision !== itemRevision || !Array.isArray(plan.rows)) throw new Error('Invalid Item plan');
    console.log(JSON.stringify(await prisma.$transaction(tx => applyItems(tx, plan.rows), {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 60000,
    })));
    return;
  }

  const [file, directory, baseline = '../docs/database-audit.json'] = args[0] === '--dry-run' ? args.slice(1) : args;
  if (!file || !directory || file.startsWith('--')) {
    throw new Error('Usage: data:items -- [--dry-run] <plan.json> <snapshot-directory> [baseline-audit.json]');
  }
  const snapshot = {} as Record<keyof typeof itemSnapshotHashes, string>;
  for (const key of Object.keys(itemSnapshotHashes) as (keyof typeof itemSnapshotHashes)[]) {
    const document = await readFile(join(directory, key + '.csv'), 'utf8');
    if (hash(document) !== itemSnapshotHashes[key]) throw new Error('Item snapshot SHA-256 mismatch: ' + key);
    snapshot[key] = document;
  }
  const audit = JSON.parse(await readFile(baseline, 'utf8'));
  if (audit.reference.revision !== itemRevision || audit.reference.sha256.items !== itemSnapshotHashes.items) {
    throw new Error('Baseline does not match pinned Item snapshot');
  }
  const candidates = buildItemCandidates(snapshot, audit.coverage.items.missingKeys);
  const existing = await prisma.$transaction(async tx => {
    await tx.$executeRaw`SET TRANSACTION READ ONLY`;
    return tx.item.findMany({ select: { id: true, name: true } });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
  const byName = new Map(existing.map(row => [row.name, row.id]));
  const target = databaseTarget();
  const checkpoint = file + '.checkpoint';
  const key = hash(JSON.stringify({ kind, itemRevision, spriteRevision, target, candidates }));
  const cached = new Map<number, ItemReportRow>();
  try {
    const previous = JSON.parse(await readFile(checkpoint, 'utf8'));
    if (previous.key !== key) throw new Error('Checkpoint belongs to a different target or item set');
    for (const row of previous.rows as ItemReportRow[]) cached.set(row.sourceId, row);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }

  const rows: ItemReportRow[] = [];
  for (let offset = 0; offset < candidates.length; offset += 8) {
    const batch = await Promise.all(candidates.slice(offset, offset + 8).map(async candidate => {
      const existingId = byName.get(candidate.name);
      const checked = cached.get(candidate.sourceId) ?? await inspect(candidate);
      if (checked.status !== 'failed' && checked.status !== 'conflict') cached.set(candidate.sourceId, checked);
      return existingId === undefined ? checked : { ...checked, status: 'existing' as const, existingId };
    }));
    rows.push(...batch);
    await writePlan(checkpoint, { key, rows: [...cached.values()] });
  }
  await writePlan(file, {
    kind, revision: itemRevision, spriteRevision, target, snapshots: itemSnapshotHashes, before: existing.length,
    proposedCreates: rows.filter(row => row.status === 'verified').length, rows,
  });
}

main().catch(error => {
  console.error(error instanceof Prisma.PrismaClientKnownRequestError || error instanceof Prisma.PrismaClientInitializationError
    ? 'Database operation failed. Check local configuration.' : (error as Error).message);
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
