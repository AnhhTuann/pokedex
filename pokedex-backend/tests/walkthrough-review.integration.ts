import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Prisma, PrismaClient } from '@prisma/client';
import { requireDisposableDatabase } from '../scripts/data-safety.js';
import { makeReviewPlan, reviewUpdates } from '../scripts/walkthrough-review-core.js';

const url = process.env.POKEDEX_TEST_DATABASE_URL;
assert.ok(url);
const target = requireDisposableDatabase(url);
const prisma = new PrismaClient({ datasourceUrl: url });
const options = { isolationLevel: Prisma.TransactionIsolationLevel.Serializable };

test('reviewed CMS updates keep identity and cover, reject drift, and roll back atomically', async () => {
  try {
    const gameVersion = 'firered';
    const language = 'vi';
    const fixture = (order: number) => ({
      gameVersion, language, order, chapterTitle: 'CMS ' + order, content: '<p>CMS ' + order + '</p>', coverImage: '/images/example.webp',
    });
    const first = await prisma.walkthrough.create({ data: fixture(1) });
    const second = await prisma.walkthrough.create({ data: fixture(2) });
    const source = [1, 2].map(order => ({
      gameVersion, language, order, chapterTitle: 'Approved ' + order, description: 'Summary',
      sections: [{ heading: 'Steps', text: 'Walk north.' }],
      references: ['https://bulbapedia.bulbagarden.net/wiki/Pallet_Town'],
    }));
    const plan = await prisma.$transaction(tx => makeReviewPlan(tx, source, gameVersion, language, target));
    assert.equal(plan.proposals.length, 2);
    assert.notEqual(plan.proposals[0].beforeSha256, plan.proposals[0].afterSha256);

    await prisma.walkthrough.update({ where: { id: second.id }, data: { description: 'Admin correction' } });
    await assert.rejects(prisma.$transaction(tx => reviewUpdates(tx, plan, [first.id, second.id], false), options),
      /CMS chapter changed/);
    assert.deepEqual(await prisma.walkthrough.findUnique({ where: { id: first.id } }), first);
    assert.deepEqual(await prisma.$transaction(tx => reviewUpdates(tx, plan, [first.id], false), options), { changed: 1, unchanged: 0 });
    assert.deepEqual(await prisma.$transaction(tx => reviewUpdates(tx, plan, [first.id], false), options), { changed: 0, unchanged: 1 });
    const applied = await prisma.walkthrough.findUniqueOrThrow({ where: { id: first.id } });
    assert.equal(applied.coverImage, first.coverImage);
    assert.equal(applied.chapterTitle, 'Approved 1');
    assert.equal((await prisma.walkthrough.findUniqueOrThrow({ where: { id: second.id } })).description, 'Admin correction');
    assert.deepEqual(await prisma.$transaction(tx => reviewUpdates(tx, plan, [first.id], true), options), { changed: 1, unchanged: 0 });
    assert.deepEqual(await prisma.walkthrough.findUnique({ where: { id: first.id } }), first);
  } finally {
    await prisma.$disconnect();
  }
});
