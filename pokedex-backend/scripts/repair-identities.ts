import 'dotenv/config';
import { Prisma, PrismaClient } from '@prisma/client';
import { readFile } from 'node:fs/promises';
import { databaseTarget, requireReviewedPlan, writePlan } from './data-safety.js';
import { inspectIdentityRepair, referenceRevision, repairIdentities } from './identity-repair-core.js';

const prisma = new PrismaClient();
const kind = 'batch-2-identity-repair';

async function main() {
  const [mode, file, digest] = process.argv.slice(2);
  if (mode === '--dry-run' && file && !digest) {
    const changes = await prisma.$transaction(async tx => {
      await tx.$executeRaw`SET TRANSACTION READ ONLY`;
      return inspectIdentityRepair(tx);
    }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
    await writePlan(file, { kind, target: databaseTarget(), referenceRevision, changes });
    return;
  }
  if (mode === '--apply' && file && digest) {
    const document = await readFile(file, 'utf8');
    const plan = JSON.parse(document);
    requireReviewedPlan(document, digest, plan.target);
    if (plan.kind !== kind || plan.referenceRevision !== referenceRevision) throw new Error('Unexpected plan type or revision');
    const result = await prisma.$transaction(tx => repairIdentities(tx, plan.changes),
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    console.log(JSON.stringify(result));
    return;
  }
  throw new Error('Usage: data:identities -- --dry-run <plan.json> or --apply <plan.json> <reviewed-sha256>');
}

main().catch(error => {
  console.error(error instanceof Prisma.PrismaClientKnownRequestError ? error.code : error.message);
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
