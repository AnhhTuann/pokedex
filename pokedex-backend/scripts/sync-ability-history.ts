import 'dotenv/config';
import { Prisma, PrismaClient } from '@prisma/client';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { catalogRows } from './ability-repair-core.js';
import { hash, requireDisposableDatabase, requireReviewedPlan, writePlan } from './data-safety.js';
import { revision, snapshotHashes } from './move-sync-core.js';
import { abilityMechanics } from '../src/lib/game-mechanics.js';

const prisma = new PrismaClient();
const kind = 'versioned-ability-assignments-v1';
const files = {
  pokemon: ['eb8a7f59134bf3763a0f3072a7794cb097413e6f6027c380a92dd8d63082ab80', 'id,identifier,species_id,height,weight,base_experience,order,is_default'],
  abilities: ['74c3588ad48e08e54ff01f432899a4028c3e91508bbd53201df85e1f6b9e9ef3', 'id,identifier,generation_id,is_main_series'],
  pokemon_abilities: ['4a79ee53d386a8ad3a89657483ddfd31594e05a5d52400fe131e5e4dfd7ec04a', 'pokemon_id,ability_id,is_hidden,slot'],
  pokemon_abilities_past: ['cc77c6d85f8323f5f52047d45671140309d19ec0eb0e5e610b68971dc9c64e02', 'pokemon_id,generation_id,ability_id,is_hidden,slot'],
  version_groups: [snapshotHashes.version_groups, 'id,identifier,generation_id,order'],
} as const;

type Row = { pokemonId: number; pokemonName: string; abilityId: number; abilityName: string;
  slot: number; hidden: boolean; sourceAbilityId: number; versionGroupId: number };

async function main() {
  const target = requireDisposableDatabase();
  const [mode, path, argument] = process.argv.slice(2);
  if (!path || !argument) throw new Error('Pass mode, plan path and snapshot directory or SHA-256');
  if (mode === '--apply') {
    const raw = await readFile(path, 'utf8');
    const plan = JSON.parse(raw) as { kind: string; target: string; revision: string; rows: Row[] };
    requireReviewedPlan(raw, argument, plan.target);
    if (plan.kind !== kind || plan.revision !== revision || !Array.isArray(plan.rows)) throw new Error('Invalid ability history plan');
    const inserted = await prisma.$transaction(async tx => {
      const pokemon = new Map((await tx.pokemon.findMany({ select: { id: true, name: true } })).map(row => [row.id, row.name]));
      const abilities = new Map((await tx.ability.findMany({ select: { id: true, name: true } })).map(row => [row.id, row.name]));
      let count = 0;
      for (let offset = 0; offset < plan.rows.length; offset += 500) {
        const values = plan.rows.slice(offset, offset + 500).map(row => {
          if (pokemon.get(row.pokemonId) !== row.pokemonName || abilities.get(row.abilityId) !== row.abilityName) throw new Error('Assignment identity changed');
          return Prisma.sql`(${row.pokemonId}, ${row.abilityId}, ${row.slot}, ${row.hidden}, ${row.sourceAbilityId}, ${row.versionGroupId}, ${revision})`;
        });
        count += await tx.$executeRaw`
          INSERT INTO "PokemonAbilityAssignment" ("pokemonId","abilityId",slot,hidden,"sourceAbilityId","versionGroupId","referenceRevision")
          VALUES ${Prisma.join(values)} ON CONFLICT DO NOTHING
        `;
      }
      return count;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 60000 });
    console.log(JSON.stringify({ inserted, reviewed: plan.rows.length }));
    return;
  }
  if (mode !== '--dry-run') throw new Error('Expected --dry-run or --apply');
  async function csv(key: keyof typeof files) {
    const document = await readFile(join(argument, key + '.csv'), 'utf8');
    if (hash(document) !== files[key][0]) throw new Error('Unexpected snapshot hash: ' + key);
    return catalogRows(document, files[key][1]);
  }
  const [sourcePokemon, sourceAbilities, current, historical, groups] = await Promise.all([
    csv('pokemon'), csv('abilities'), csv('pokemon_abilities'), csv('pokemon_abilities_past'), csv('version_groups'),
  ]);
  const [scope, abilities] = await prisma.$transaction(async tx => {
    await tx.$executeRaw`SET TRANSACTION READ ONLY`;
    return [await tx.$queryRaw<{ id: number; name: string; speciesId: number; sourceId: number; versionGroup: string }[]>`
      SELECT DISTINCT p.id, p.name, p."speciesId", COALESCE(s."externalId", p."pokedexNumber") AS "sourceId", l."versionGroup"
      FROM "PokemonVersionedMove" l JOIN "Pokemon" p ON p.id = l."pokemonId"
      LEFT JOIN "PokemonSourceIdentity" s ON s."pokemonId" = p.id AND s.namespace = 'pokemon'
      WHERE NOT EXISTS (SELECT 1 FROM "PokemonLegacyAlias" a WHERE a."legacyPokemonId" = p.id)
      ORDER BY l."versionGroup", p.id
    `, await tx.ability.findMany({ select: { id: true, name: true } })];
  });
  const groupIndex = new Map(groups.map(([id, name, generation]) => [name, { id: +id, generation: +generation }]));
  const pokemonIndex = new Map(sourcePokemon.map(row => [row[0], row]));
  const abilityIndex = new Map(sourceAbilities.map(row => [row[0], row]));
  const local = new Map(abilities.map(row => [row.name, row.id]));
  type Slot = { generation: number; ability: string; hidden: boolean; slot: number };
  const byPokemon = new Map<string, Slot[]>();
  for (const [pokemon, generation, ability, hidden, slot] of [
    ...current.map(([pokemon, ability, hidden, slot]) => [pokemon, 'Infinity', ability, hidden, slot]),
    ...historical,
  ]) {
    const entries = byPokemon.get(pokemon) ?? [];
    entries.push({ generation: Number(generation), ability, hidden: hidden === '1', slot: Number(slot) });
    byPokemon.set(pokemon, entries);
  }
  for (const entries of byPokemon.values()) entries.sort((a, b) => a.generation - b.generation);
  const rows: Row[] = [];
  const deferred = [];
  for (const entry of scope) {
    const group = groupIndex.get(entry.versionGroup);
    if (!group || abilityMechanics(entry.versionGroup) !== 'supported') continue;
    const key = String(entry.sourceId);
    const pokemon = pokemonIndex.get(key);
    if (!pokemon || pokemon[1] !== entry.name || Number(pokemon[2]) !== entry.speciesId || !byPokemon.has(key)) {
      deferred.push({ ...entry, reason: 'No verified source assignment' });
      continue;
    }
    const used = new Set<number>();
    for (const slot of byPokemon.get(key) ?? []) {
      if (slot.generation < group.generation || used.has(slot.slot)) continue;
      used.add(slot.slot);
      if (!slot.ability || (slot.hidden && group.generation < 5)) continue;
      const source = abilityIndex.get(slot.ability);
      const abilityName = source?.[1];
      const abilityId = abilityName && local.get(abilityName);
      if (!abilityName || !abilityId || !source || Number(source[2]) > group.generation) {
        deferred.push({ ...entry, slot: slot.slot, sourceAbilityId: slot.ability, reason: 'Ability identity or generation unverified' });
        continue;
      }
      rows.push({ pokemonId: entry.id, pokemonName: entry.name, abilityId, abilityName,
        slot: slot.slot, hidden: slot.hidden, sourceAbilityId: Number(slot.ability), versionGroupId: group.id });
    }
  }
  await writePlan(path, { kind, target, revision, rows, deferred });
}

main().catch(error => {
  console.error(error instanceof Prisma.PrismaClientKnownRequestError ? error.code : error.message);
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
