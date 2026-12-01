import 'dotenv/config';
import { Prisma, PrismaClient } from '@prisma/client';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { databaseTarget, hash, requireReviewedPlan, writePlan } from './data-safety.js';
import { applyMoves, buildMoveCandidates, revision, snapshotHashes, verifyMove, type Candidate, type MoveReportRow } from './move-sync-core.js';

const prisma = new PrismaClient();
const kind = 'move-incremental-v2';

async function inspect(candidate: Candidate): Promise<MoveReportRow> {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch('https://pokeapi.co/api/v2/move/' + candidate.sourceId + '/', {
        signal: AbortSignal.timeout(10000), redirect: 'error',
      });
      if (response.status === 404) return { ...candidate, status: 'held', reason: 'Live source returned 404' };
      if (!response.ok) throw new Error('Live source returned HTTP ' + response.status);
      const verification = verifyMove(candidate, await response.json());
      const status = verification.differences.length ? 'conflict' : candidate.eligible ? 'verified' : 'held';
      const reason = status === 'held'
        ? candidate.classification === 'game-specific' || candidate.classification === 'main-series'
          ? 'No learnset evidence or currently supported move type'
          : 'Outside the incremental learnable-move catalog scope'
        : undefined;
      return { ...candidate, status, verification, reason };
    } catch (error) {
      if (attempt === 2) return { ...candidate, status: 'failed', reason: error instanceof Error ? error.message : 'Source request failed' };
      await setTimeout(400 * 2 ** attempt);
    }
  }
}

async function main() {
  const [mode, file, argument, baseline] = process.argv.slice(2);
  if (!file || !argument) throw new Error('Usage: data:moves -- --dry-run <plan.json> <snapshot-directory> <baseline-audit.json> or --apply <plan.json> <digest>');
  if (mode === '--apply') {
    const document = await readFile(file, 'utf8');
    const plan = JSON.parse(document);
    requireReviewedPlan(document, argument, plan.target);
    if (plan.kind !== kind || plan.revision !== revision || !Array.isArray(plan.rows)) throw new Error('Invalid move plan');
    console.log(JSON.stringify(await prisma.$transaction(tx => applyMoves(tx, plan.rows), {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 30000,
    })));
    return;
  }
  if (mode !== '--dry-run' || !baseline) throw new Error('Dry-run requires the snapshot directory and baseline audit');

  const files = Object.entries(snapshotHashes) as [keyof typeof snapshotHashes, string][];
  const snapshot = {} as Record<keyof typeof snapshotHashes, string>;
  for (const [key, expected] of files) {
    const contents = await readFile(join(argument, key + '.csv'), 'utf8');
    if (hash(contents) !== expected) throw new Error('Snapshot hash mismatch: ' + key);
    snapshot[key] = contents;
  }
  const audit = JSON.parse(await readFile(baseline, 'utf8'));
  if (audit.reference.revision !== revision || audit.reference.sha256.moves !== snapshotHashes.moves) throw new Error('Baseline audit does not match pinned moves');
  const candidates = buildMoveCandidates(snapshot, audit.coverage.moves.missingKeys);
  const existing = await prisma.$transaction(async tx => {
    await tx.$executeRaw`SET TRANSACTION READ ONLY`;
    return tx.move.findMany({ select: { id: true, name: true } });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
  const byName = new Map(existing.map(row => [row.name, row.id]));
  const target = databaseTarget();
  const checkpoint = file + '.checkpoint';
  const key = hash(JSON.stringify({ kind, revision, target, candidates }));
  const cached = new Map<number, MoveReportRow>();
  try {
    const data = JSON.parse(await readFile(checkpoint, 'utf8'));
    if (data.key !== key) throw new Error('Checkpoint belongs to a different target or candidate set');
    for (const row of data.rows as MoveReportRow[]) cached.set(row.sourceId, row);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
  const rows: MoveReportRow[] = [];
  for (let offset = 0; offset < candidates.length; offset += 8) {
    const checked = await Promise.all(candidates.slice(offset, offset + 8).map(async candidate => {
      const existingId = byName.get(candidate.stats.name);
      if (existingId !== undefined) return { ...candidate, status: 'existing' as const, existingId };
      const prior = cached.get(candidate.sourceId);
      const result = prior ?? await inspect(candidate);
      if (result.status !== 'failed' && result.status !== 'conflict' && result.verification) cached.set(candidate.sourceId, result);
      return result;
    }));
    rows.push(...checked);
    await writePlan(checkpoint, { key, rows: [...cached.values()] });
  }
  await writePlan(file, {
    kind, revision, target, snapshots: snapshotHashes, before: existing.length,
    proposedCreates: rows.filter(row => row.status === 'verified').length, rows,
  });
}

main().catch(error => {
  console.error(error instanceof Prisma.PrismaClientKnownRequestError ? error.code : error.message);
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
