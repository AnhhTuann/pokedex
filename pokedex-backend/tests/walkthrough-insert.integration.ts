import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Prisma, PrismaClient } from '@prisma/client';
import { hash, requireDisposableDatabase, requireReviewedPlan } from '../scripts/data-safety.js';
import { applyInsertPlan, makeInsertPlan, makeInsertRollbackPlan, rollbackInsertPlan } from '../scripts/walkthrough-insert-core.js';

const url = process.env.POKEDEX_TEST_DATABASE_URL;
assert.ok(url);
const target = requireDisposableDatabase(url);
process.env.DATABASE_URL = url;
const prisma = new PrismaClient({ datasourceUrl: url });
const gameVersion = 'sword-shield-isle-of-armor';
const language = 'en';
const fixture = (order: number) => ({ gameVersion, language, order, chapterTitle: 'CMS ' + order, content: '<p>Existing</p>' });
const chapter = (order: number, chapterTitle = 'Draft ' + order) => ({
  gameVersion, language, order, chapterTitle, description: 'Summary',
  sections: [{ heading: 'Steps', text: 'Travel to Dewford.' }],
  references: ['https://bulbapedia.bulbagarden.net/wiki/Dewford_Town'],
});
const options = { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted };
const prepare = (source: unknown) => prisma.$transaction(tx => makeInsertPlan(tx, source, gameVersion, language, target));
const digest = (plan: unknown) => hash(JSON.stringify(plan));
const current = () => prisma.walkthrough.findMany({ where: { gameVersion, language }, orderBy: { order: 'asc' } });

test('reviewed gap insertion preserves later chapters and enforces ownership, concurrency and rollback', async () => {
  try {
    assert.deepEqual(await current(), [], 'Run this regression on a separate disposable database with an empty fixture scope');
    const baseline = await Promise.all([1, 2, 12, 13].map(order => prisma.walkthrough.create({ data: fixture(order) })));
    const positions = [3, 4, 5, 6, 7, 8, 9, 10, 11];
    const plan = await prepare(positions.map(order => chapter(order)));
    const sha = digest(plan);
    const apply = () => prisma.$transaction(tx => applyInsertPlan(tx, plan, sha, positions), options);

    const occupied = await prepare([chapter(12), chapter(14, 'cms 13')]);
    assert.deepEqual(occupied.conflicts.map(item => item.order), [12, 14]);
    await assert.rejects(prisma.$transaction(tx => applyInsertPlan(tx, occupied, digest(occupied), [12]), options), /approved insertion/);
    assert.throws(() => requireReviewedPlan(JSON.stringify(plan), hash('stale'), target), /digest or database target/);
    assert.throws(() => requireReviewedPlan(JSON.stringify(plan), sha, 'elsewhere'), /digest or database target/);

    const stale = await prisma.walkthrough.create({ data: fixture(11) });
    await assert.rejects(apply(), /changed since review: 11/);
    assert.deepEqual((await current()).map(row => row.order), [1, 2, 11, 12, 13]);
    await prisma.walkthrough.delete({ where: { id: stale.id } });

    const competing = await prepare(positions.map(order => chapter(order)));
    const concurrent = await Promise.allSettled([apply(), prisma.$transaction(
      tx => applyInsertPlan(tx, competing, digest(competing), positions), options)]);
    assert.equal(concurrent.filter(result => result.status === 'fulfilled').length, 1);
    const winner = concurrent[0].status === 'fulfilled' ? plan : competing;
    const winnerSha = digest(winner);
    assert.deepEqual(await prisma.$transaction(tx => applyInsertPlan(tx, winner, winnerSha, positions), options),
      { created: 0, unchanged: 9 });
    const rows = await current();
    assert.deepEqual(rows.map(row => row.order), Array.from({ length: 13 }, (_, i) => i + 1));
    assert.deepEqual(rows.filter(row => !positions.includes(row.order)), baseline);

    const rollback = await prisma.$transaction(tx => makeInsertRollbackPlan(tx, winner, winnerSha, positions));
    const idAt = (position: number) => rollback.entries.find(entry => entry.after.order === position)!.id;
    const edited = idAt(4);
    await prisma.walkthrough.update({ where: { id: edited }, data: { description: 'Editor correction' } });
    await assert.rejects(prisma.$transaction(tx => rollbackInsertPlan(tx, rollback, [idAt(3), edited]), options), /changed since review/);
    assert.equal((await current()).length, 13);
    const selected = positions.filter(order => order !== 4).map(idAt);
    assert.deepEqual(await prisma.$transaction(tx => rollbackInsertPlan(tx, rollback, selected), options), { removed: 8, unchanged: 0 });
    assert.deepEqual(await prisma.$transaction(tx => rollbackInsertPlan(tx, rollback, selected), options), { removed: 0, unchanged: 8 });
    const remaining = await current();
    assert.deepEqual(remaining.filter(row => row.id !== edited), baseline);
    assert.equal(remaining.find(row => row.id === edited)?.description, 'Editor correction');
    await assert.rejects(prisma.$transaction(tx => applyInsertPlan(tx, winner, winnerSha, [3]), options), /changed since review/);
  } finally {
    await prisma.$disconnect();
  }
});
