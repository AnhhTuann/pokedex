import { randomUUID } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import type { Prisma, Walkthrough } from '@prisma/client';
import { hash } from './data-safety.js';
import { validateGuideEntities } from './walkthrough-entities.js';
import { parseDrafts } from './walkthrough-review-core.js';

type Draft = ReturnType<typeof parseDrafts>['drafts'][number];
type Proposal = { after: Draft; afterSha256: string };
export type InsertPlan = {
  kind: 'walkthrough-reviewed-insert-v1';
  target: string;
  planId: string;
  gameVersion: string;
  language: string;
  source: unknown;
  proposals: Proposal[];
  conflicts: { order: number; ids: number[] }[];
};
type RollbackEntry = Proposal & { id: number };
export type InsertRollbackPlan = {
  kind: 'walkthrough-reviewed-insert-rollback-v1';
  target: string;
  insertionSha256: string;
  entries: RollbackEntry[];
};

const matchesIdentity = (row: Walkthrough, draft: Draft) =>
  row.order === draft.order || row.chapterTitle.trim().toLowerCase() === draft.chapterTitle.toLowerCase();

export async function makeInsertPlan(tx: Prisma.TransactionClient, source: unknown, gameVersion: string, language: string, target: string) {
  const { drafts, entities } = parseDrafts(source, gameVersion, language);
  await validateGuideEntities(tx, entities, gameVersion);
  const rows = await tx.walkthrough.findMany({ where: { gameVersion, language }, orderBy: { id: 'asc' } });
  const plan: InsertPlan = { kind: 'walkthrough-reviewed-insert-v1', target, planId: randomUUID(), gameVersion, language, source, proposals: [], conflicts: [] };
  for (const after of drafts) {
    const ids = rows.filter(row => matchesIdentity(row, after)).map(row => row.id);
    if (ids.length) plan.conflicts.push({ order: after.order, ids });
    else plan.proposals.push({ after, afterSha256: hash(after.content) });
  }
  return plan;
}

function selectProposals(plan: InsertPlan, positions: number[]) {
  if (plan.kind !== 'walkthrough-reviewed-insert-v1' || !positions.length || new Set(positions).size !== positions.length) {
    throw new Error('Expected an insertion plan and explicit unique positions');
  }
  const { drafts, entities } = parseDrafts(plan.source, plan.gameVersion, plan.language);
  const proposals = positions.map(order => {
    const selected = plan.proposals.filter(({ after }) => after.order === order);
    const draft = drafts.find(chapter => chapter.order === order);
    if (!draft || selected.length !== 1 || plan.conflicts.some(entry => entry.order === order) ||
        !isDeepStrictEqual(draft, selected[0].after) || selected[0].afterSha256 !== hash(draft.content)) {
      throw new Error('Position has no consistent approved insertion: ' + order);
    }
    return selected[0];
  });
  return { proposals, entities };
}

async function receipts(tx: Prisma.TransactionClient, digest: string) {
  const rows = await tx.$queryRaw<{ position: number; chapterId: number; rolledBack: boolean }[]>`
    SELECT "position", "chapterId", "rolledBack" FROM "WalkthroughInsertionReceipt" WHERE "planSha256" = ${digest}
  `;
  return new Map(rows.map(row => [row.position, row]));
}

export async function applyInsertPlan(tx: Prisma.TransactionClient, plan: InsertPlan, digest: string, positions: number[]) {
  const { proposals, entities } = selectProposals(plan, positions);
  // Acquire before the first read. READ COMMITTED sees writers that finished while we waited.
  await tx.$executeRaw`LOCK TABLE "Walkthrough" IN SHARE ROW EXCLUSIVE MODE`;
  await validateGuideEntities(tx, entities, plan.gameVersion);
  const rows = await tx.walkthrough.findMany({ where: { gameVersion: plan.gameVersion, language: plan.language } });
  const owned = await receipts(tx, digest);
  let created = 0;
  for (const { after } of proposals) {
    const matches = rows.filter(row => matchesIdentity(row, after));
    const receipt = owned.get(after.order);
    if (receipt && !receipt.rolledBack && matches.length === 1 &&
        isDeepStrictEqual(matches[0], { id: receipt.chapterId, coverImage: null, ...after })) continue;
    if (receipt || matches.length) throw new Error('CMS position or title changed since review: ' + after.order);
    const row = await tx.walkthrough.create({ data: after });
    await tx.$executeRaw`
      INSERT INTO "WalkthroughInsertionReceipt" ("planSha256", "position", "chapterId")
      VALUES (${digest}, ${after.order}, ${row.id})
    `;
    created++;
  }
  return { created, unchanged: positions.length - created };
}

export async function makeInsertRollbackPlan(tx: Prisma.TransactionClient, plan: InsertPlan, digest: string, positions: number[]) {
  const { proposals } = selectProposals(plan, positions);
  const owned = await receipts(tx, digest);
  const entries = proposals.map(proposal => {
    const receipt = owned.get(proposal.after.order);
    if (!receipt || receipt.rolledBack) throw new Error('No insertion receipt for position ' + proposal.after.order);
    return { ...proposal, id: receipt.chapterId };
  });
  return { kind: 'walkthrough-reviewed-insert-rollback-v1', target: plan.target, insertionSha256: digest, entries } satisfies InsertRollbackPlan;
}

export async function rollbackInsertPlan(tx: Prisma.TransactionClient, plan: InsertRollbackPlan, ids: number[]) {
  if (plan.kind !== 'walkthrough-reviewed-insert-rollback-v1' || !ids.length || new Set(ids).size !== ids.length) {
    throw new Error('Expected a rollback plan and explicit unique IDs');
  }
  await tx.$executeRaw`LOCK TABLE "Walkthrough" IN SHARE ROW EXCLUSIVE MODE`;
  const owned = await receipts(tx, plan.insertionSha256);
  let removed = 0;
  for (const id of ids) {
    const selected = plan.entries.filter(entry => entry.id === id);
    if (selected.length !== 1 || hash(selected[0].after.content) !== selected[0].afterSha256) {
      throw new Error('ID has no consistent approved rollback: ' + id);
    }
    const { after } = selected[0];
    const current = await tx.walkthrough.findUnique({ where: { id } });
    const receipt = owned.get(after.order);
    if (receipt?.chapterId === id && receipt.rolledBack && !current) continue;
    if (!receipt || receipt.chapterId !== id || receipt.rolledBack || !isDeepStrictEqual(current, { id, coverImage: null, ...after })) {
      throw new Error('Inserted chapter changed since review: ' + id);
    }
    await tx.walkthrough.delete({ where: { id } });
    await tx.$executeRaw`
      UPDATE "WalkthroughInsertionReceipt" SET "rolledBack" = true WHERE "planSha256" = ${plan.insertionSha256}
      AND "position" = ${after.order} AND "chapterId" = ${id}
    `;
    removed++;
  }
  return { removed, unchanged: ids.length - removed };
}
