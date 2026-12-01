import 'dotenv/config';
import { Prisma, PrismaClient } from '@prisma/client';
import { readFile } from 'node:fs/promises';
import { databaseTarget, requireReviewedPlan, writePlan } from './data-safety.js';
import { makeReviewPlan, reviewUpdates, type ReviewPlan } from './walkthrough-review-core.js';

const prisma = new PrismaClient();
async function main() {
  const [mode, file, third, fourth, output] = process.argv.slice(2);
  if (mode === '--dry-run' && file && third && fourth && output) {
    const source: unknown = JSON.parse(await readFile(file, 'utf8'));
    const plan = await prisma.$transaction(async tx => {
      await tx.$executeRaw`SET TRANSACTION READ ONLY`;
      return makeReviewPlan(tx, source, third, fourth, databaseTarget());
    }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
    await writePlan(output, plan);
    console.log(JSON.stringify({ proposals: plan.proposals.length, conflicts: plan.conflicts.length }));
    return;
  }
  if ((mode === '--apply' || mode === '--rollback') && file && third && fourth && !output) {
    if (!/^[1-9]\d*(?:,[1-9]\d*)*$/.test(fourth)) throw new Error('Explicit comma-separated CMS chapter IDs required');
    const ids = fourth.split(',').map(Number);
    if (ids.some(id => !Number.isSafeInteger(id) || id > 2147483647)) throw new Error('Invalid chapter ID');
    const document = await readFile(file, 'utf8');
    const plan = JSON.parse(document) as ReviewPlan;
    requireReviewedPlan(document, third, plan.target);
    const result = await prisma.$transaction(tx => reviewUpdates(tx, plan, ids, mode === '--rollback'),
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 30000 });
    console.log(JSON.stringify(result));
    return;
  }
  throw new Error('Usage: data:walkthrough-review -- --dry-run <draft> <game> <language> <plan>, or --apply|--rollback <plan> <sha256> <chapter-ids>');
}

main().catch(error => {
  console.error(error instanceof Prisma.PrismaClientKnownRequestError || error instanceof Prisma.PrismaClientInitializationError
    ? 'Database operation failed. Check local configuration.' : (error as Error).message);
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
