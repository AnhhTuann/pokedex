import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { PrismaClient } from '@prisma/client';
import sharp from 'sharp';
import { hash, requireDisposableDatabase } from './data-safety.js';
import { parseDrafts } from './walkthrough-review-core.js';
import { guideArtwork, validateGuideEntities } from './walkthrough-entities.js';

type Position = { gameVersion: string; language: string; order: number };
type Row = Position & { id: number; chapterTitle: string; content: string; description: string | null; coverImage: string | null };
type Receipt = { chapterId: number; position: number; planSha256: string; rolledBack: boolean };
type Evidence = { sha: string | null; planSha: string | null };
const identity = ({ gameVersion, language, order }: Position) => [gameVersion, language, order].join('/');
const json = async (file: string) => JSON.parse(await readFile(file, 'utf8'));
function index(rows: Row[]) {
  const byPosition = new Map<string, Row[]>();
  for (const row of rows) {
    const id = identity(row);
    byPosition.set(id, [...(byPosition.get(id) ?? []), row]);
  }
  return byPosition;
}

async function main() {
  const [applicationSnapshot, receiptSnapshot, stateDirectory] = process.argv.slice(2);
  if (!applicationSnapshot || !receiptSnapshot || !stateDirectory) {
    throw new Error('Expected read-only CMS snapshot, receipt snapshot and reviewed-plan directory');
  }
  requireDisposableDatabase();
  const database = new PrismaClient();
  try {
    const application: Row[] = await json(applicationSnapshot);
    const receipts: Receipt[] = await json(receiptSnapshot);
    const preview = await database.$transaction(async tx => {
      await tx.$executeRaw`SET TRANSACTION READ ONLY`;
      return tx.walkthrough.findMany({ orderBy: { id: 'asc' } });
    });
    const cms = index(application);
    const local = index(preview);
    const manifest = (await json('../docs/batch-2-progress.json')).walkthrough;
    const evidence = new Map<string, Evidence[]>();
    function remember(id: string, entry: Evidence) {
      evidence.set(id, [...(evidence.get(id) ?? []), entry]);
    }
    function scan(value: unknown, scope?: {gameVersion: string; language: string}) {
      if (!value || typeof value !== 'object') return;
      const record = value as Record<string, unknown>;
      const gameVersion = record.gameVersion ?? scope?.gameVersion;
      const language = record.language ?? scope?.language;
      if (typeof gameVersion === 'string' && typeof language === 'string' && typeof record.order === 'number') {
        const id = identity({ gameVersion, language, order: record.order });
        if (record.verified === true) {
          remember(id, {
            sha: typeof record.afterSha256 === 'string' ? record.afterSha256 : null,
            planSha: typeof record.planSha256 === 'string' ? record.planSha256 : null,
          });
        }
        for (const batch of ['batch2c', 'batch2d']) {
          const audit = record[batch] as Record<string, unknown> | undefined;
          if (audit?.draftStatus === 'fact-checked-and-import-validated' && typeof audit.draftContentSha256 === 'string') {
            remember(id, {sha: audit.draftContentSha256, planSha: null});
          }
        }
      }
      Object.values(record).forEach(child => scan(child, scope));
    }
    for (const [key, value] of Object.entries(manifest)) if (key !== 'fasttrack' && key !== 'finalization') scan(value);
    for (const [gameVersion, languages] of Object.entries(manifest.fasttrack.games)) {
      for (const [language, value] of Object.entries(languages as Record<string, unknown>)) scan(value, { gameVersion, language });
    }

    const independentPlans = (manifest.independentAudit?.dataVerificationPlans ?? []) as { sha256: string }[];
    const relevant = new Set([...receipts.map(receipt => receipt.planSha256),
      ...independentPlans.map(plan => plan.sha256),
      ...[...evidence.values()].flatMap(entries => entries.flatMap(entry => entry.planSha ?? []))]);
    const insertPlans = new Map<string, Map<number, Omit<Row, 'id'>>>();
    const reviewedUpdates = new Map<number, Omit<Row, 'id'>[]>();
    const sameContent = (row: Row, expected: Omit<Row, 'id'>) =>
      identity(row) === identity(expected) && row.content === expected.content && row.chapterTitle === expected.chapterTitle &&
      row.description === expected.description && row.coverImage === (expected.coverImage ?? null);
    for (const path of await readdir(stateDirectory, { recursive: true })) {
      if (!path.endsWith('.json') || !/(?:walkthrough|insert|update|review|plan)/.test(path)) continue;
      const raw = await readFile(join(stateDirectory, path), 'utf8');
      const sha = hash(raw);
      if (!relevant.has(sha)) continue;
      const plan = JSON.parse(raw);
      if (plan.kind !== 'walkthrough-reviewed-insert-v1' && plan.kind !== 'walkthrough-reviewed-update-v1') continue;
      for (const {after, afterSha256} of plan.proposals) {
        if (hash(after.content) !== afterSha256) continue;
        remember(identity(after), {sha: afterSha256, planSha: sha});
        if (plan.kind === 'walkthrough-reviewed-insert-v1') {
          const entries = insertPlans.get(sha) ?? new Map();
          entries.set(after.order, after);
          insertPlans.set(sha, entries);
        } else {
          const entries = reviewedUpdates.get(after.id) ?? [];
          entries.push(after);
          reviewedUpdates.set(after.id, entries);
        }
      }
    }
    const receiptStatus = receipts.map(receipt => {
      const plan = insertPlans.get(receipt.planSha256)?.get(receipt.position);
      const row = preview.find(candidate => candidate.id === receipt.chapterId);
      const status = receipt.rolledBack ? 'rolled-back' : !row ? 'missing-row' : !plan ? 'missing-plan'
        : identity(row) !== identity(plan) ? 'identity-mismatch'
        : sameContent(row, plan) ? 'match'
        : reviewedUpdates.get(row.id)?.some(expected => sameContent(row, expected)) ? 'reviewed-update'
        : 'content-diverged';
      return {...receipt, status, identity: row ? identity(row) : null};
    });

    const drafts = new Map<string, {chapterTitle: string; description: string; sha: string;
      entityCheck: string | null; sections: number}>();
    const issues: {file: string; issue: string}[] = [];
    const sources = new Set<string>();
    const artwork = new Map<string, boolean>();
    const repeatedSections = new Map<string, Set<string>>();
    let entityReferences = 0;
    const guideDirectory = 'prisma/seeds/guides';
    for (const path of (await readdir(guideDirectory, { recursive: true })).sort()) {
      if (!path.endsWith('.json')) continue;
      const [game, filename] = path.split('/');
      try {
        const raw = await json(join(guideDirectory, path));
        const {drafts: parsed, entities} = parseDrafts(raw, game, filename.slice(0, -5));
        entityReferences += entities.length;
        let entityCheck = null;
        try {
          await database.$transaction(async tx => {
            await tx.$executeRaw`SET TRANSACTION READ ONLY`;
            await validateGuideEntities(tx, entities, game);
          }, {timeout: 30000});
          for (const entity of entities.filter(entity => entity.artwork)) {
            const path = guideArtwork(entity);
            if (!artwork.has(path)) {
              const metadata = await sharp('public' + path).metadata();
              artwork.set(path, metadata.format === 'webp' && !!metadata.width && !!metadata.height);
            }
            if (!artwork.get(path)) throw new Error('Invalid guide WebP: ' + path);
          }
        } catch (error) {
          entityCheck = (error as Error).message.split('\n')[0];
          issues.push({file: path, issue: entityCheck});
        }
        for (const [offset, row] of parsed.entries()) {
          const id = identity(row);
          if (drafts.has(id)) throw new Error('Duplicate draft position: ' + id);
          const rawChapter = raw[offset];
          for (const source of rawChapter.references) sources.add(new URL(source).href);
          for (const section of rawChapter.sections) {
            const normalized = section.text.trim().replace(/\s+/g, ' ').toLowerCase();
            if (normalized.length < 80) continue;
            const sectionHash = hash(normalized);
            const positions = repeatedSections.get(sectionHash) ?? new Set();
            positions.add(id);
            repeatedSections.set(sectionHash, positions);
          }
          drafts.set(id, {chapterTitle: row.chapterTitle, description: row.description, sha: hash(row.content),
            entityCheck, sections: rawChapter.sections.length});
        }
      } catch (error) {
        issues.push({file: path, issue: (error as Error).message});
      }
    }

    const ids = new Set([...drafts.keys(), ...evidence.keys(), ...cms.keys(), ...local.keys()]);
    const positions = [...ids].sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).map(id => {
      const draft = drafts.get(id);
      const appRows = cms.get(id) ?? [];
      const previewRows = local.get(id) ?? [];
      const entries = evidence.get(id) ?? [];
      const shas = [...new Set(entries.flatMap(entry => entry.sha ?? []))];
      const matches = (row: Row) => !!draft && hash(row.content) === draft.sha &&
        row.chapterTitle === draft.chapterTitle && row.description === draft.description;
      const previewMatches = previewRows.filter(matches).map(row => row.id);
      const cmsMatches = appRows.filter(matches).map(row => row.id);
      const verified = draft && shas.includes(draft.sha);
      const [game, language, order] = id.split('/');
      const other = language === 'vi' ? 'en' : 'vi';
      const pair = drafts.get(game + '/' + other + '/' + order);
      return {id, draftSha256: draft?.sha, entityCheck: draft?.entityCheck, historicalEvidence: entries.length,
        historicalHashes: shas.length, verification: verified ? 'draft-hash-match' : entries.length ? 'historical-only' : 'no-evidence',
        previewIds: previewRows.map(row => row.id), previewMatches, cmsIds: appRows.map(row => row.id), cmsMatches,
        translation: !!pair, sectionCount: draft?.sections, translatedSectionCount: pair?.sections,
        application: !verified ? null : appRows.length > 1 ? 'editorial-conflict' : cmsMatches.length ? 'published'
          : appRows.length ? 'pending-update-approval' : 'pending-insert-approval'};
    });
    const repeatedText = [...repeatedSections.values()].filter(ids => ids.size >= 5).map(ids => [...ids]);
    console.log(JSON.stringify({issues, positions, receipts: receiptStatus, sources: sources.size,
      entityReferences, artworkFiles: artwork.size, repeatedText}));
  } finally {
    await database.$disconnect();
  }
}

main().catch(error => {
  console.error((error as Error).message);
  process.exitCode = 1;
});
