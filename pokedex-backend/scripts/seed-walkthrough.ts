import 'dotenv/config';
import { PrismaClient, Prisma } from '@prisma/client';
import { readFile } from 'node:fs/promises';
import { databaseTarget, hash, requireReviewedPlan, writePlan } from './data-safety.js';
import { classifyChapter, parseChapters } from './walkthrough-import-core.js';
import { validateGuideEntities, type GuideEntity } from './walkthrough-entities.js';

const prisma = new PrismaClient();
async function main() {
  const [mode, file, gameOrDigest, language, planFile] = process.argv.slice(2);
  if (!file || !gameOrDigest) throw new Error('Usage: seed:walkthrough -- --dry-run <source.json> <game> <vi|en> <plan.json>, or --apply <plan.json> <sha256>');
  const document = await readFile(file, 'utf8');
  const input: unknown = JSON.parse(document);
  if (mode === '--apply') {
    const reviewed = input as { version: number; target: string; gameVersion: string; language: string; input: unknown; appends: number[] };
    requireReviewedPlan(document, gameOrDigest, reviewed.target);
    if (reviewed.version !== 1) throw new Error('Unsupported plan version');
    const entities: GuideEntity[] = [];
    const chapters = parseChapters(reviewed.input, reviewed.gameVersion, reviewed.language, entity => entities.push(entity));
    const result = await prisma.$transaction(async tx => {
      // Serialize import and CMS writes even though the current schema has no unique position constraint.
      await tx.$executeRaw`LOCK TABLE "Walkthrough" IN SHARE ROW EXCLUSIVE MODE`;
      const rows = await tx.walkthrough.findMany({ where: { gameVersion: reviewed.gameVersion, language: reviewed.language } });
      await validateGuideEntities(tx, entities, reviewed.gameVersion);
      const classified = chapters.map(chapter => ({ chapter, state: classifyChapter(chapter, rows) }));
      if (classified.some(({chapter, state}) => state === 'conflict' || (state === 'append' && !reviewed.appends.includes(chapter.order)))) {
        throw new Error('Database differs from reviewed plan or contains administrator edits; review a new dry-run');
      }
      const data = classified.filter(x => x.state === 'append').map(x => x.chapter);
      if (data.length) await tx.walkthrough.createMany({ data });
      return { created: data.length, unchanged: chapters.length - data.length };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    console.log(JSON.stringify(result));
    return;
  }
  if (mode !== '--dry-run' || !language || !planFile) throw new Error('Specify --dry-run and the game, language and plan path');
  const entities: GuideEntity[] = [];
  const chapters = parseChapters(input, gameOrDigest, language, entity => entities.push(entity));
  const { rows, resolvedEntities } = await prisma.$transaction(async tx => {
    await tx.$executeRaw`SET TRANSACTION READ ONLY`;
    const resolvedEntities = await validateGuideEntities(tx, entities, gameOrDigest);
    const rows = await tx.walkthrough.findMany({ where: { gameVersion: gameOrDigest, language }, orderBy: { id: 'asc' } });
    return { rows, resolvedEntities };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
  const results = chapters.map(chapter => ({
    order: chapter.order,
    state: classifyChapter(chapter, rows),
    proposed: { title: chapter.chapterTitle, contentSha256: hash(chapter.content) },
    existing: rows.filter(row => row.order === chapter.order ||
      row.chapterTitle.trim().toLowerCase() === chapter.chapterTitle.toLowerCase())
      .map(row => ({ id: row.id, order: row.order, title: row.chapterTitle, contentSha256: hash(row.content) })),
  }));
  await writePlan(planFile, { version: 1, target: databaseTarget(), gameVersion: gameOrDigest, language, input, resolvedEntities,
    appends: results.filter(x => x.state === 'append').map(x => x.order), results });
}
main().catch(error => {
  console.error(error instanceof Prisma.PrismaClientKnownRequestError || error instanceof Prisma.PrismaClientInitializationError
    ? 'Database operation failed. Check local configuration.' : (error as Error).message);
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
