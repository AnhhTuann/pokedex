import 'dotenv/config';
import { Prisma, PrismaClient } from '@prisma/client';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { catalogRows } from './ability-repair-core.js';
import { hash, requireDisposableDatabase, requireReviewedPlan, writePlan } from './data-safety.js';
import { revision } from './move-sync-core.js';

const prisma = new PrismaClient();
const kind = 'versioned-encounters-v1';
const files = {
  encounters: ['edaa1ffbfee0b7db4852d0fe97ce972d321e9c7702eabcb352c28fe14e44c6ee', 'id,version_id,location_area_id,encounter_slot_id,pokemon_id,min_level,max_level'],
  encounter_slots: ['76a42b1d7e59699d217b541284ee08780e6721c7e0979cf1a3f2e1db4083a117', 'id,version_group_id,encounter_method_id,slot,rarity'],
  encounter_methods: ['99327ac41c463b8bcca18d04b56cad3d5532fec70dd7eb869b9ca650a007e291', 'id,identifier,order'],
  encounter_condition_value_map: ['4e197b8c3e9c427a90f84471a18cfc55afe6838b43506118310c856e8ee8877f', 'encounter_id,encounter_condition_value_id'],
  encounter_condition_values: ['b78fd7d1aab6f6b171bc47c03b9cd3ed93bc2ffd41c24e95beb6f737a52aa124', 'id,encounter_condition_id,identifier,is_default'],
  pokemon: ['eb8a7f59134bf3763a0f3072a7794cb097413e6f6027c380a92dd8d63082ab80', 'id,identifier,species_id,height,weight,base_experience,order,is_default'],
  versions: ['70083465865a6a69a9aad2be3fc3915078c6ff740f14a090b1367d8ec9cfc3cd', 'id,version_group_id,identifier'],
  location_areas: ['18dec9ed306cfaa29d5528b5753c1c6960f076d1ceb931af603f21d3f8a246a7', 'id,location_id,game_index,identifier'],
  locations: ['2af5d6a1151d5ae402f9da1d5513bc1c7437795e69b140787c7aab3f6ed7eaa3', 'id,region_id,identifier'],
  regions: ['dbd1ecc3f014b67c1a9452611fca5d13542ebc3524f3a4188b5a6cb1ca911d79', 'id,identifier'],
} as const;

type Row = {
  sourceId: number; sourcePokemonId: number; pokemonId: number; name: string; speciesId: number;
  versionName: string; region: string | null; location: string; locationName: string; sourceAreaId: number;
  method: string; minLevel: number; maxLevel: number; chance: number; conditions: string[];
  sourceSlotId: number; sourceSlot: number | null;
};
type Plan = { kind: string; target: string; revision: string; rows: Row[] };
type Identity = { id: number; pokedexNumber: number; name: string; speciesId: number | null; externalId: number | null };

async function identities(tx: Prisma.TransactionClient) {
  return tx.$queryRaw<Identity[]>`
    SELECT p.id, p."pokedexNumber", p.name, p."speciesId", s."externalId"
    FROM "Pokemon" p LEFT JOIN "PokemonSourceIdentity" s
      ON s."pokemonId" = p.id AND s.namespace = 'pokemon'
    WHERE NOT EXISTS (SELECT 1 FROM "PokemonLegacyAlias" a WHERE a."legacyPokemonId" = p.id)
  `;
}

async function dryRun(file: string, directory: string, versionFilter?: string) {
  async function read(name: keyof typeof files) {
    const content = await readFile(join(directory, name + '.csv'), 'utf8');
    const [digest, header] = files[name];
    if (hash(content) !== digest) throw new Error('Unexpected snapshot hash: ' + name);
    return catalogRows(content, header);
  }
  async function index(name: keyof typeof files) {
    return new Map((await read(name)).map(row => [row[0], row]));
  }
  const [source, slots, methods, conditionValues, conditionMap, pokemon, versions, areas, locations, regions] = await Promise.all([
    read('encounters'), index('encounter_slots'), index('encounter_methods'), index('encounter_condition_values'),
    read('encounter_condition_value_map'), index('pokemon'), index('versions'), index('location_areas'), index('locations'), index('regions'),
  ]);
  if (versionFilter && ![...versions.values()].some(row => row[2] === versionFilter)) throw new Error('Unknown version');
  const [local, legacy] = await prisma.$transaction(async tx => {
    await tx.$executeRaw`SET TRANSACTION READ ONLY`;
    return [await identities(tx), await tx.encounter.findMany({
      select: { id: true, pokemonId: true, versionName: true, locationName: true },
      where: versionFilter ? { versionName: versionFilter } : undefined,
    })];
  }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
  const byNumber = new Map(local.map(row => [String(row.pokedexNumber), row]));
  const bySource = new Map(local.filter(row => row.externalId != null).map(row => [String(row.externalId), row]));
  const conditions = new Map<string, string[]>();
  for (const [encounterId, valueId] of conditionMap) {
    const value = conditionValues.get(valueId)?.[2];
    if (!value) throw new Error('Unknown condition: ' + valueId);
    const list = conditions.get(encounterId) ?? [];
    list.push(value);
    conditions.set(encounterId, list);
  }
  const rows: Row[] = [];
  const unresolved: { sourceId: string; sourcePokemonId: string; versionName: string; reason: string }[] = [];
  const perVersion = Object.fromEntries([...versions.values()].filter(row => !versionFilter || row[2] === versionFilter)
    .map(row => [row[2], { source: 0, importable: 0 }]));
  const covered = new Set<string>();
  for (const [sourceId, versionId, areaId, slotId, sourcePokemonId, min, max] of source) {
    const version = versions.get(versionId);
    if (!version) throw new Error('Unknown source version: ' + versionId);
    const versionName = version[2];
    if (versionFilter && versionName !== versionFilter) continue;
    perVersion[versionName].source++;
    const slot = slots.get(slotId);
    const method = slot && methods.get(slot[2])?.[1];
    const area = areas.get(areaId);
    const location = area && locations.get(area[1]);
    const sourcePokemon = pokemon.get(sourcePokemonId);
    if (!sourcePokemon || !area || !location || !slot || !method) throw new Error('Broken encounter source relation: ' + sourceId);
    if (![min, max, slot[4]].every(value => /^\d+$/.test(value)) ||
        Number(min) < 1 || Number(max) < Number(min) || Number(max) > 100 || Number(slot[4]) > 100) {
      throw new Error('Invalid encounter levels or probability: ' + sourceId);
    }
    const identity = bySource.get(sourcePokemonId) ?? byNumber.get(sourcePokemonId);
    const speciesId = Number(sourcePokemon[2]);
    const reason = slot[1] !== version[1] ? 'slot-version-group-conflict'
      : identity?.name !== sourcePokemon[1] || identity.speciesId !== speciesId ||
        (identity.externalId != null && String(identity.externalId) !== sourcePokemonId) ? 'unconfirmed-pokemon' : null;
    if (reason || !identity) {
      unresolved.push({ sourceId, sourcePokemonId, versionName, reason: reason ?? 'unconfirmed-pokemon' });
      continue;
    }
    const locationName = location[2] + '-' + (area[3] || 'area');
    rows.push({
      sourceId: Number(sourceId), sourcePokemonId: Number(sourcePokemonId), pokemonId: identity.id,
      name: identity.name, speciesId, versionName, region: regions.get(location[1])?.[1] ?? null,
      location: location[2], locationName, sourceAreaId: Number(areaId), method, minLevel: Number(min),
      maxLevel: Number(max), chance: Number(slot[4]), conditions: (conditions.get(sourceId) ?? []).sort(),
      sourceSlotId: Number(slotId), sourceSlot: slot[3] === '' ? null : Number(slot[3]),
    });
    perVersion[versionName].importable++;
    covered.add(JSON.stringify([identity.pokedexNumber, versionName, locationName]));
  }
  const legacyWithoutMatch = legacy.filter(row => !covered.has(JSON.stringify([row.pokemonId, row.versionName, row.locationName])));
  await writePlan(file, {
    kind, target: requireDisposableDatabase(), revision, files, perVersion, rows, unresolved,
    legacyMatched: legacy.length - legacyWithoutMatch.length, legacyWithoutMatch,
  });
}

async function apply(file: string, digest: string, rollback: boolean) {
  const raw = await readFile(file, 'utf8');
  const plan = JSON.parse(raw) as Plan;
  requireReviewedPlan(raw, digest, plan.target);
  if (plan.kind !== kind || plan.revision !== revision || !Array.isArray(plan.rows)) throw new Error('Invalid encounter plan');
  if (rollback) {
    const removed = await prisma.$executeRaw`DELETE FROM "VersionedEncounter" WHERE "planSha256" = ${digest}`;
    console.log(JSON.stringify({ removed }));
    return;
  }
  const groups = new Map<string, Row[]>();
  for (const row of plan.rows) {
    const group = groups.get(row.versionName) ?? [];
    group.push(row);
    groups.set(row.versionName, group);
  }
  for (const [version, rows] of groups) {
    const sync = () => prisma.$transaction(async tx => {
      const local = new Map((await identities(tx)).map(row => [row.id, row]));
      let inserted = 0;
      for (let offset = 0; offset < rows.length; offset += 500) {
        const values = rows.slice(offset, offset + 500).map(row => {
          const current = local.get(row.pokemonId);
          if (current?.name !== row.name || current.speciesId !== row.speciesId ||
              (current.externalId ?? current.pokedexNumber) !== row.sourcePokemonId) throw new Error('Encounter identity changed');
          return Prisma.sql`(${revision}, ${row.sourceId}, ${row.sourcePokemonId}, ${row.pokemonId}, ${version},
            ${row.region}, ${row.location}, ${row.locationName}, ${row.sourceAreaId}, ${row.method},
            ${row.minLevel}, ${row.maxLevel}, ${row.chance}, ${row.conditions}::text[],
            ${row.sourceSlotId}, ${row.sourceSlot}, ${digest})`;
        });
        inserted += await tx.$executeRaw`
          INSERT INTO "VersionedEncounter"
            ("referenceRevision","sourceId","sourcePokemonId","pokemonId","versionName","region","location","locationName",
             "sourceAreaId","method","minLevel","maxLevel","chance","conditions","sourceSlotId","sourceSlot","planSha256")
          VALUES ${Prisma.join(values)}
          ON CONFLICT ("referenceRevision", "sourceId") DO NOTHING
        `;
      }
      return inserted;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 60000 });
    for (let attempt = 1; ; attempt++) {
      try {
        const inserted = await sync();
        console.log(JSON.stringify({ version, inserted, reviewed: rows.length }));
        break;
      } catch (error) {
        if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2034' || attempt === 3) throw error;
        await new Promise(resolve => setTimeout(resolve, 100 * attempt));
      }
    }
  }
}

async function main() {
  const [mode, file, argument, version] = process.argv.slice(2);
  requireDisposableDatabase();
  if (!file || !argument) throw new Error('Pass mode, plan path and snapshot directory or SHA-256');
  if (mode === '--dry-run') await dryRun(file, argument, version);
  else if (mode === '--apply' || mode === '--rollback') await apply(file, argument, mode === '--rollback');
  else throw new Error('Expected --dry-run, --apply or --rollback');
}

main().catch(error => {
  console.error(error instanceof Prisma.PrismaClientKnownRequestError ? error.code : error.message);
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
