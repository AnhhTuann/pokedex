import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { Prisma, PrismaClient } from '@prisma/client';
import { hash, requireDisposableDatabase } from '../scripts/data-safety.js';
import { applyMoves, type MoveReportRow } from '../scripts/move-sync-core.js';

const url = process.env.POKEDEX_TEST_DATABASE_URL;
assert.ok(url);
requireDisposableDatabase(url);
const planFile = process.env.POKEDEX_TEST_MOVE_PLAN;
assert.ok(planFile);
const expectedDigest = process.env.POKEDEX_TEST_MOVE_PLAN_SHA256;
assert.ok(expectedDigest);
const prisma = new PrismaClient({ datasourceUrl: url });
const options = { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 30000 };

test('move import rolls back atomically and retains curated moves across reruns', async () => {
  try {
    const document = await readFile(planFile, 'utf8');
    assert.equal(hash(document), expectedDigest);
    const { rows, proposedCreates } = JSON.parse(document) as { rows: MoveReportRow[]; proposedCreates: number };
    const eligible = rows.filter(row => row.status === 'verified' && row.eligible);
    assert.ok(eligible.length > 1);
    assert.equal(eligible.length, proposedCreates);
    const prior = eligible[0];
    assert.ok(prior.verification);
    const curated = await prisma.move.create({ data: { ...prior.verification.fields, effect: 'Manually reviewed' } });
    const before = await prisma.move.count();

    await assert.rejects(prisma.$transaction(async tx => {
      const result = await applyMoves(tx, rows);
      assert.equal(result.created, eligible.length - 1);
      throw new Error('Inject failure before commit');
    }, options), /Inject failure before commit/);
    assert.equal(await prisma.move.count(), before);

    const result = await prisma.$transaction(tx => applyMoves(tx, rows), options);
    assert.equal(result.created, eligible.length - 1);
    assert.equal(result.after, before + result.created);
    assert.equal(await prisma.move.count(), result.after);
    const rerun = await prisma.$transaction(tx => applyMoves(tx, rows), options);
    assert.equal(rerun.created, 0);
    assert.equal(rerun.kept, eligible.length);
    assert.deepEqual(await prisma.move.findUnique({ where: { id: curated.id } }), curated);
    assert.equal(await prisma.move.count({ where: { name: { in: rows.filter(row => !row.eligible).map(row => row.stats.name) } } }), 0);
  } finally {
    await prisma.$disconnect();
  }
});
