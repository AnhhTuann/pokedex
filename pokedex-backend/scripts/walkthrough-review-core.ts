import { isDeepStrictEqual } from 'node:util';
import type { Prisma, Walkthrough } from '@prisma/client';
import { hash } from './data-safety.js';
import { parseChapters } from './walkthrough-import-core.js';
import { validateGuideEntities, type GuideEntity } from './walkthrough-entities.js';

const kind = 'walkthrough-reviewed-update-v1';
export type ReviewPlan = {
  kind: typeof kind;
  target: string;
  gameVersion: string;
  language: string;
  source: unknown;
  proposals: { before: Walkthrough; after: Walkthrough; beforeSha256: string; afterSha256: string }[];
  conflicts: { order: number; ids: number[]; reason: string }[];
};

export function parseDrafts(source: unknown, gameVersion: string, language: string) {
  const entities: GuideEntity[] = [];
  const drafts = parseChapters(source, gameVersion, language, entity => entities.push(entity));
  return { drafts, entities };
}

export async function makeReviewPlan(tx: Prisma.TransactionClient, source: unknown, gameVersion: string, language: string, target: string) {
  const { drafts, entities } = parseDrafts(source, gameVersion, language);
  await validateGuideEntities(tx, entities, gameVersion);
  const rows = await tx.walkthrough.findMany({ where: { gameVersion, language }, orderBy: { id: 'asc' } });
  const plan: ReviewPlan = { kind, target, gameVersion, language, source, proposals: [], conflicts: [] };
  for (const draft of drafts) {
    const occupied = rows.filter(row => row.order === draft.order ||
      row.chapterTitle.trim().toLowerCase() === draft.chapterTitle.toLowerCase());
    if (occupied.length !== 1 || occupied[0]?.order !== draft.order) {
      plan.conflicts.push({ order: draft.order, ids: occupied.map(row => row.id), reason: 'Expected one existing chapter at this position' });
      continue;
    }
    const before = occupied[0];
    const after = { ...before, ...draft };
    plan.proposals.push({ before, after, beforeSha256: hash(before.content), afterSha256: hash(after.content) });
  }
  return plan;
}

export async function reviewUpdates(tx: Prisma.TransactionClient, plan: ReviewPlan, ids: number[], rollback: boolean) {
  if (plan.kind !== kind || !Array.isArray(plan.proposals) || !ids.length || new Set(ids).size !== ids.length) {
    throw new Error('Expected a valid plan and explicit unique chapter IDs');
  }
  const { drafts, entities } = parseDrafts(plan.source, plan.gameVersion, plan.language);
  await tx.$executeRaw`LOCK TABLE "Walkthrough" IN SHARE ROW EXCLUSIVE MODE`;
  if (!rollback) await validateGuideEntities(tx, entities, plan.gameVersion);

  const rows = await tx.walkthrough.findMany({ where: { gameVersion: plan.gameVersion, language: plan.language } });
  let changed = 0;
  for (const id of ids) {
    const selected = plan.proposals.filter(proposal => proposal.before.id === id);
    if (selected.length !== 1) throw new Error('Chapter ID not present exactly once in reviewed plan: ' + id);
    const [{ before, after, beforeSha256, afterSha256 }] = selected;
    const draft = drafts.find(candidate => candidate.order === before.order);
    if (!draft || !isDeepStrictEqual(after, { ...before, ...draft }) || before.gameVersion !== plan.gameVersion ||
        before.language !== plan.language || hash(before.content) !== beforeSha256 || hash(after.content) !== afterSha256) {
      throw new Error('Inconsistent chapter proposal: ' + id);
    }
    const expected = rollback ? after : before;
    const desired = rollback ? before : after;
    const current = rows.find(row => row.id === id);
    if (rows.some(row => row.id !== id && (row.order === desired.order ||
        row.chapterTitle.trim().toLowerCase() === desired.chapterTitle.trim().toLowerCase()))) {
      throw new Error('CMS title or order conflict for chapter ' + id);
    }
    if (isDeepStrictEqual(current, desired)) continue;
    if (!isDeepStrictEqual(current, expected)) throw new Error('CMS chapter changed since review: ' + id);
    const updated = await tx.walkthrough.update({
      where: { id },
      data: { chapterTitle: desired.chapterTitle, description: desired.description, content: desired.content },
    });
    rows.splice(rows.findIndex(row => row.id === id), 1, updated);
    changed++;
  }
  return { changed, unchanged: ids.length - changed };
}
