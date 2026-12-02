import 'dotenv/config';
import { Prisma, PrismaClient } from '@prisma/client';
import { readFile } from 'node:fs/promises';
import { hash, requireDisposableDatabase, requireReviewedPlan, slug, writePlan } from './data-safety.js';
import { revision } from './move-sync-core.js';

const prisma = new PrismaClient();
const kind = 'special-move-references-v1';
type Candidate = { sourceId: number; slug: string; class: string; status: string };

async function main() {
  const target = requireDisposableDatabase();
  const [mode, path, argument] = process.argv.slice(2);
  if (!path || !argument) throw new Error('Pass mode, plan path and progress manifest or SHA-256');
  if (mode === '--dry-run') {
    const raw = await readFile(argument, 'utf8');
    const { moves } = JSON.parse(raw) as { moves: { snapshotRevision: string; candidates: Candidate[] } };
    if (moves.snapshotRevision !== revision) throw new Error('Unexpected manifest revision');
    const rows = moves.candidates.filter(candidate => candidate.status === 'held');
    if (rows.length !== 104 || rows.some(row => !Number.isSafeInteger(row.sourceId) ||
      !/^[a-z0-9]+(?:-+[a-z0-9]+)*$/.test(row.slug) || !slug.test(row.class))) throw new Error('Unexpected held candidates');
    await writePlan(path, { kind, target, revision, manifestSha256: hash(raw), rows });
    return;
  }
  if (mode !== '--apply') throw new Error('Expected --dry-run or --apply');
  const raw = await readFile(path, 'utf8');
  const plan = JSON.parse(raw) as { kind: string; target: string; revision: string; rows: Candidate[] };
  requireReviewedPlan(raw, argument, plan.target);
  if (plan.kind !== kind || plan.revision !== revision || plan.rows?.length !== 104) throw new Error('Invalid reference plan');
  const inserted = await prisma.$executeRaw`
    INSERT INTO "SpecialMoveReference" ("sourceId", name, classification, "referenceRevision")
    VALUES ${Prisma.join(plan.rows.map(row => Prisma.sql`(${row.sourceId},${row.slug},${row.class},${revision})`))}
    ON CONFLICT DO NOTHING
  `;
  console.log(JSON.stringify({ inserted, reviewed: plan.rows.length }));
}

main().catch(error => {
  console.error(error instanceof Prisma.PrismaClientKnownRequestError ? error.code : error.message);
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
