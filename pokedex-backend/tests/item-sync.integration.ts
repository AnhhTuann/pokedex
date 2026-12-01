import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { Prisma, PrismaClient } from '@prisma/client';
import { hash, requireDisposableDatabase } from '../scripts/data-safety.js';
import { applyItems, type ItemReportRow } from '../scripts/item-sync-core.js';

const url = process.env.POKEDEX_TEST_DATABASE_URL;
const file = process.env.POKEDEX_TEST_ITEM_PLAN;
const digest = process.env.POKEDEX_TEST_ITEM_PLAN_SHA256;
assert.ok(url && file && digest);
requireDisposableDatabase(url);
const prisma = new PrismaClient({ datasourceUrl: url });
const options = { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 60000 };

test('verified item import rolls back, is idempotent, and preserves manually edited catalog rows', async () => {
  try {
    const document = await readFile(file, 'utf8');
    assert.equal(hash(document), digest);
    const { rows, proposedCreates } = JSON.parse(document) as { rows: ItemReportRow[]; proposedCreates: number };
    const eligible = rows.filter(row => row.status === 'verified');
    assert.equal(eligible.length, proposedCreates);
    assert.ok(eligible.length > 1);
    const curated = await prisma.item.create({ data: { name: eligible[0].name, cost: 42, effect: 'Curated', spriteUrl: '/images/items/custom.webp' } });

    await assert.rejects(prisma.$transaction(async tx => {
      const changes = await applyItems(tx, rows);
      assert.equal(changes.created, eligible.length - 1);
      throw new Error('Inject failure before commit');
    }, options), /Inject failure/);
    assert.equal(await prisma.item.count(), 1);

    const imported = await prisma.$transaction(tx => applyItems(tx, rows), options);
    assert.equal(imported.created, eligible.length - 1);
    assert.equal(await prisma.item.count(), eligible.length);
    assert.equal(await prisma.item.count({ where: { cost: null } }), eligible.length - 1);
    const rerun = await prisma.$transaction(tx => applyItems(tx, rows), options);
    assert.equal(rerun.created, 0);
    assert.equal(rerun.kept, eligible.length);
    assert.deepEqual(await prisma.item.findUnique({ where: { id: curated.id } }), curated);
    assert.equal(await prisma.item.count({ where: { name: { in: rows.filter(row => row.status === 'held').map(row => row.name) } } }), 0);
  } finally {
    await prisma.$disconnect();
  }
});
