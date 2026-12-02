import 'dotenv/config';
import { Prisma, PrismaClient } from '@prisma/client';
import { readFile } from 'node:fs/promises';
import { databaseTarget, requireReviewedPlan, writePlan } from './data-safety.js';
import { makeReviewPlan, reviewUpdates, type ReviewPlan } from './walkthrough-review-core.js';

import {
  applyInsertPlan, makeInsertPlan, makeInsertRollbackPlan, rollbackInsertPlan,
  type InsertPlan, type InsertRollbackPlan,
} from './walkthrough-insert-core.js';

const prisma = new PrismaClient();
const insertOptions = { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted, timeout: 30000 };

function parseSelection(value: string) {
  if (!/^[1-9]\d*(?:,[1-9]\d*)*$/.test(value)) throw new Error('Explicit comma-separated IDs or positions required');
  const values = value.split(',').map(Number);
  if (values.some(id => !Number.isSafeInteger(id) || id > 2147483647)) throw new Error('Invalid ID or position');
  return values;
}
async function main() {
  const [mode, file, third, fourth, output] = process.argv.slice(2);
  if ((mode === '--dry-run' || mode === '--dry-run-insert') && file && third && fourth && output) {
    const source: unknown = JSON.parse(await readFile(file, 'utf8'));
    const plan = await prisma.$transaction(async tx => {
      await tx.$executeRaw`SET TRANSACTION READ ONLY`;
      const prepare = mode === '--dry-run' ? makeReviewPlan : makeInsertPlan;
      return prepare(tx, source, third, fourth, databaseTarget());
    }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
    await writePlan(output, plan);
    console.log(JSON.stringify({ proposals: plan.proposals.length, conflicts: plan.conflicts.length }));
    return;
  }
  if (file && third && fourth &&
      ((mode === '--dry-run-insert-rollback' && output) || ((mode === '--insert' || mode === '--rollback-insert') && !output))) {
    const selected = parseSelection(fourth);
    const document = await readFile(file, 'utf8');
    const plan = JSON.parse(document) as InsertPlan | InsertRollbackPlan;
    requireReviewedPlan(document, third, plan.target);
    if (mode === '--rollback-insert' && plan.kind === 'walkthrough-reviewed-insert-rollback-v1') {
      console.log(JSON.stringify(await prisma.$transaction(tx => rollbackInsertPlan(tx, plan, selected), insertOptions)));
      return;
    }
    if (plan.kind !== 'walkthrough-reviewed-insert-v1') throw new Error('Expected a reviewed insertion plan');
    if (mode === '--dry-run-insert-rollback' && output) {
      const rollback = await prisma.$transaction(async tx => {
        await tx.$executeRaw`SET TRANSACTION READ ONLY`;
        return makeInsertRollbackPlan(tx, plan, third, selected);
      }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
      await writePlan(output, rollback);
      return;
    }
    if (mode !== '--insert') throw new Error('Expected a reviewed insertion rollback plan');
    console.log(JSON.stringify(await prisma.$transaction(tx => applyInsertPlan(tx, plan, third, selected), insertOptions)));
    return;
  }
  if ((mode === '--apply' || mode === '--rollback') && file && third && fourth && !output) {
    const ids = parseSelection(fourth);
    const document = await readFile(file, 'utf8');
    const plan = JSON.parse(document) as ReviewPlan;
    requireReviewedPlan(document, third, plan.target);
    const result = await prisma.$transaction(tx => reviewUpdates(tx, plan, ids, mode === '--rollback'),
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 30000 });
    console.log(JSON.stringify(result));
    return;
  }
  throw new Error('Usage: data:walkthrough-review -- --dry-run <draft> <game> <language> <plan>, --dry-run-insert <draft> <game> <language> <plan>, or see docs/DATA_SYNC.md for apply and rollback');
}

main().catch(error => {
  console.error(error instanceof Prisma.PrismaClientKnownRequestError || error instanceof Prisma.PrismaClientInitializationError
    ? 'Database operation failed. Check local configuration.' : (error as Error).message);
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
