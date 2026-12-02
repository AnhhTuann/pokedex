import 'dotenv/config';
import { Prisma, PrismaClient } from '@prisma/client';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { catalogRows } from './ability-repair-core.js';
import { hash, requireDisposableDatabase, requireReviewedPlan, writePlan } from './data-safety.js';
import { revision, snapshotHashes } from './move-sync-core.js';

const prisma = new PrismaClient();
const kind = 'move-history-v1';
const files = {
  move_flavor_text: ['de633840c49991a5a180453f311b1ce3c517fb70998f5e95be2bf4bf17dac63b', 'move_id,version_group_id,language_id,flavor_text'],
  move_effect_prose: ['f6d9bf0d28433a010a8b8b6a0a14d1ef72fbfcb997717f71b0e34483b7ee9697', 'move_effect_id,local_language_id,short_effect,effect'],
  move_effect_changelog: ['b91d0ce3565c86e7592a528643c613c862d3247efeb5d20faa75d03381a84fab', 'id,effect_id,changed_in_version_group_id'],
  move_effect_changelog_prose: ['d59e545768510ff4659550de6a12ddd414c3fe4d8b9749f4b5dd36877b7d4dfc', 'move_effect_changelog_id,local_language_id,effect'],
  moves: [snapshotHashes.moves, 'id,identifier,generation_id,type_id,power,pp,accuracy,priority,target_id,damage_class_id,effect_id,effect_chance,contest_type_id,contest_effect_id,super_contest_effect_id'],
  move_changelog: ['86c1511f6a0e29dcc5a885c5b8f125ffd502afbec9f69c7f2b85a3e0e8b001f8', 'move_id,changed_in_version_group_id,type_id,power,pp,accuracy,priority,target_id,effect_id,effect_chance'],
  version_groups: [snapshotHashes.version_groups, 'id,identifier,generation_id,order'],
  types: [snapshotHashes.types, 'id,identifier,generation_id,damage_class_id'],
  move_damage_classes: ['b7101ceca4dff152537a2fb5c439ca4030b05f86442c643812c0b7b6ccf16f1b', 'id,identifier'],
} as const;

type Properties = {
  type: string | null; damageClass: string | null; power: number | null; pp: number | null;
  accuracy: number | null; priority: number | null; effectSourceId: number | null;
  effectChance: number | null; categoryRule: string;
  description: string | null; effect: string | null; effectScope: string | null;
};
type Row = { moveId: number; moveName: string; versionGroup: string; properties: Properties };

function proseRows(document: string, header: string) {
  const width = header.split(',').length;
  const rows: string[][] = [];
  let row: string[] = [];
  const fields = /(?:"((?:[^"]|"")*)"|([^",\r\n]*))(,|\r?\n|$)/gy;
  const input = document.trimEnd();
  let cursor = 0;
  while (cursor < input.length) {
    const match = fields.exec(input);
    if (!match || !match[0].length) throw new Error('Invalid quoted snapshot CSV');
    cursor = fields.lastIndex;
    row.push(match[1]?.replaceAll('""', '"') ?? match[2]);
    if (match[3] !== ',') {
      if (row.length !== width) throw new Error('Unexpected prose CSV row');
      rows.push(row);
      row = [];
    }
  }
  if (rows.shift()?.join(',') !== header || row.length) throw new Error('Unexpected prose CSV header or end');
  return rows;
}

async function main() {
  const target = requireDisposableDatabase();
  const [mode, path, argument] = process.argv.slice(2);
  if (!path || !argument) throw new Error('Pass mode, plan path and snapshot directory or SHA-256');
  if (mode === '--apply') {
    const document = await readFile(path, 'utf8');
    const plan = JSON.parse(document) as { kind: string; target: string; revision: string; rows: Row[] };
    requireReviewedPlan(document, argument, plan.target);
    if (plan.kind !== kind || plan.revision !== revision || !Array.isArray(plan.rows)) throw new Error('Invalid move history plan');
    const inserted = await prisma.$transaction(async tx => {
      const local = new Map((await tx.move.findMany({ select: { id: true, name: true } })).map(row => [row.id, row.name]));
      let count = 0;
      for (let offset = 0; offset < plan.rows.length; offset += 500) {
        const values = plan.rows.slice(offset, offset + 500).map(row => {
          if (local.get(row.moveId) !== row.moveName) throw new Error('Move identity changed');
          return Prisma.sql`(${row.moveId}, ${row.versionGroup}, ${JSON.stringify(row.properties)}::jsonb, ${revision})`;
        });
        count += await tx.$executeRaw`
          INSERT INTO "MoveVersionProperties" ("moveId", "versionGroup", properties, "referenceRevision")
          VALUES ${Prisma.join(values)}
          ON CONFLICT ("moveId", "versionGroup") DO UPDATE SET properties = EXCLUDED.properties
          WHERE "MoveVersionProperties"."referenceRevision" = EXCLUDED."referenceRevision"
            AND NOT "MoveVersionProperties".properties ? 'effect'
            AND EXCLUDED.properties - ARRAY['description','effect','effectScope'] = "MoveVersionProperties".properties
        `;
      }
      return count;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 60000 });
    console.log(JSON.stringify({ inserted, reviewed: plan.rows.length }));
    return;
  }
  if (mode !== '--dry-run') throw new Error('Expected --dry-run or --apply');
  async function csv(key: keyof typeof files, prose = false) {
    const document = await readFile(join(argument, key + '.csv'), 'utf8');
    if (hash(document) !== files[key][0]) throw new Error('Unexpected snapshot hash: ' + key);
    return (prose ? proseRows : catalogRows)(document, files[key][1]);
  }
  const [moves, changes, groups, types, categories, flavor, effects, effectChanges, effectChangeProse] = await Promise.all([
    csv('moves'), csv('move_changelog'), csv('version_groups'), csv('types'), csv('move_damage_classes'),
    csv('move_flavor_text', true), csv('move_effect_prose', true), csv('move_effect_changelog'), csv('move_effect_changelog_prose', true),
  ]);
  const byGroup = new Map(groups.map(([id, name, generation, order]) => [id, { name, generation: +generation, order: +order }]));
  const byMove = new Map(moves.map(row => [row[1], row]));
  const byType = new Map(types.map(row => [row[0], row]));
  const byCategory = new Map(categories.map(([id, name]) => [id, name]));
  const english = '9';
  const descriptionByScope = new Map(flavor.filter(row => row[2] === english)
    .map(([id, group, , text]) => [`${id}:${byGroup.get(group)?.name}`, text]));
  const effectById = new Map(effects.filter(row => row[1] === english).map(([id, , , text]) => [id, text]));
  const historicalText = new Map(effectChangeProse.filter(row => row[1] === english).map(([id, , text]) => [id, text]));
  const historicalEffects = new Map<string, { order: number; text: string | null }[]>();
  for (const [id, effect, group] of effectChanges) {
    const boundary = byGroup.get(group);
    if (!boundary) throw new Error('Unknown effect changelog boundary: ' + group);
    const list = historicalEffects.get(effect) ?? [];
    list.push({ order: boundary.order, text: historicalText.get(id) ?? null });
    historicalEffects.set(effect, list);
  }
  for (const list of historicalEffects.values()) list.sort((a, b) => a.order - b.order);
  const byChange = new Map<string, { order: number; values: string[] }[]>();
  for (const [id, group, ...values] of changes) {
    const boundary = byGroup.get(group);
    if (!boundary) throw new Error('Unknown historical boundary: ' + group);
    const entries = byChange.get(id) ?? [];
    entries.push({ order: boundary.order, values });
    byChange.set(id, entries);
  }
  for (const entries of byChange.values()) entries.sort((a, b) => b.order - a.order);
  const sourcePairs = await prisma.$transaction(async tx => {
    await tx.$executeRaw`SET TRANSACTION READ ONLY`;
    return tx.$queryRaw<{ moveId: number; moveName: string; versionGroup: string }[]>`
      SELECT DISTINCT move.id AS "moveId", move.name AS "moveName", learn."versionGroup"
      FROM "PokemonVersionedMove" learn JOIN "Move" move ON move.id = learn."moveId"
      ORDER BY learn."versionGroup", move.id
    `;
  });
  const byName = new Map([...byGroup.values()].map(group => [group.name, group]));
  const unsupported = new Set(['legends-arceus', 'legends-za', 'champions']);
  const deferred = [];
  const rows: Row[] = [];
  const number = (value: string) => value === '' ? null : Number(value);
  for (const pair of sourcePairs) {
    const group = byName.get(pair.versionGroup);
    const source = byMove.get(pair.moveName);
    if (!group || !source || group.generation < Number(source[2]) || unsupported.has(group.name)) {
      deferred.push({ ...pair, reason: 'No verified ruleset in the standard move changelog' });
      continue;
    }
    // Each changelog row describes the previous value of the fields changed at its boundary.
    const values = [source[3], source[4], source[6], source[5], source[7], source[8], source[10], source[11]];
    for (const change of byChange.get(source[0]) ?? []) {
      if (group.order >= change.order) break;
      change.values.forEach((value, index) => { if (value !== '') values[index] = value; });
    }
    const type = byType.get(values[0]);
    const byElement = group.generation < 4 && source[9] !== '1';
    const damageClass = byCategory.get(byElement ? type?.[3] ?? '' : source[9]) ?? null;
    const history = historicalEffects.get(values[6])?.find(entry => entry.order > group.order);
    const effect = history ? history.text : effectById.get(values[6]) ?? null;
    rows.push({ ...pair, properties: {
      type: type?.[1] ?? null, damageClass, power: number(values[1]), pp: number(values[2]),
      accuracy: number(values[3]), priority: number(values[4]), effectSourceId: number(values[6]),
      description: descriptionByScope.get(`${source[0]}:${group.name}`) ?? null, effect,
      effectScope: effect ? history ? 'historical-excerpt' : 'snapshot-effect' : null,
      effectChance: number(values[7]), categoryRule: group.generation < 4 ? 'type-based' : 'move-based',
    } });
  }
  await writePlan(path, { kind, target, revision, files, rows, deferred });
}

main().catch(error => {
  console.error(error instanceof Prisma.PrismaClientKnownRequestError ? error.code : error.message);
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
