import 'dotenv/config';
import { Prisma, PrismaClient } from '@prisma/client';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { catalogRows } from './ability-repair-core.js';
import { databaseTarget, hash, requireReviewedPlan, writePlan } from './data-safety.js';
import { revision, snapshotHashes } from './move-sync-core.js';
import { classicVersionGroups, isClassicVersionGroup } from '../src/lib/classic-version-groups.js';

const prisma = new PrismaClient();
const kind = 'classic-learnset-v1';
const files = {
  pokemon: 'eb8a7f59134bf3763a0f3072a7794cb097413e6f6027c380a92dd8d63082ab80',
  moves: snapshotHashes.moves,
  pokemon_moves: snapshotHashes.pokemon_moves,
  version_groups: snapshotHashes.version_groups,
  pokemon_move_methods: '20a2fb09936d94ecf95144d9d5753ca2c172f591709c148779b8ee8c5796155a',
  machines: 'fe70116e294ec7da7402bf94ffecf4e6ea8f9a28161839bd99db68c357c23e77',
};

type Row = { pokemonId: number; pokemonNumber: number; pokemonName: string; speciesId: number; moveId: number;
  moveName: string; method: string; level: number; order: number | null };

async function main() {
  const [mode, file, argument, requestedGroup = 'firered-leafgreen'] = process.argv.slice(2);
  if (!file || !argument) throw new Error('Pass mode, plan path and snapshot directory or SHA-256');
  if (mode === '--apply') {
    const raw = await readFile(file, 'utf8');
    const plan = JSON.parse(raw) as { kind: string; target: string; revision: string; group: unknown; rows: Row[] };
    requireReviewedPlan(raw, argument, plan.target);
    if (plan.kind !== kind || plan.revision !== revision || !Array.isArray(plan.rows) || !isClassicVersionGroup(plan.group)) {
      throw new Error('Invalid learnset plan');
    }
    const group = plan.group;
    const inserted = await prisma.$transaction(async tx => {
      const pokemon = new Map((await tx.pokemon.findMany({ select: { id: true, name: true, pokedexNumber: true, speciesId: true } })).map(row => [row.id, row]));
      const moves = new Map((await tx.move.findMany({ select: { id: true, name: true } })).map(row => [row.id, row.name]));
      let count = 0;
      for (let offset = 0; offset < plan.rows.length; offset += 500) {
        const values = plan.rows.slice(offset, offset + 500).map(row => {
          const current = pokemon.get(row.pokemonId);
          if (!current || current.name !== row.pokemonName || current.pokedexNumber !== row.pokemonNumber ||
              current.speciesId !== row.speciesId || moves.get(row.moveId) !== row.moveName) throw new Error('Learnset identity changed');
          return Prisma.sql`(${row.pokemonId},${row.moveId},${group},${row.method},${row.level},${row.order},${revision})`;
        });
        count += await tx.$executeRaw`
          INSERT INTO "PokemonVersionedMove"
            ("pokemonId","moveId","versionGroup","learnMethod","levelLearnedAt","sourceOrder","referenceRevision")
          VALUES ${Prisma.join(values)} ON CONFLICT DO NOTHING
        `;
      }
      return count;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 60000 });
    console.log(JSON.stringify({ inserted, reviewed: plan.rows.length }));
    return;
  }
  if (mode !== '--dry-run' || !isClassicVersionGroup(requestedGroup)) throw new Error('Expected --dry-run with a supported group or --apply');
  const group = requestedGroup;
  const groupId = classicVersionGroups[group];
  async function read(name: keyof typeof files, header: string) {
    const contents = await readFile(join(argument, name + '.csv'), 'utf8');
    if (hash(contents) !== files[name]) throw new Error('Unexpected snapshot hash: ' + name);
    return catalogRows(contents, header);
  }
  const [snapshotPokemon, snapshotMoves, sourceRows, groups, methods, machines] = await Promise.all([
    read('pokemon', 'id,identifier,species_id,height,weight,base_experience,order,is_default'),
    read('moves','id,identifier,generation_id,type_id,power,pp,accuracy,priority,target_id,damage_class_id,effect_id,effect_chance,contest_type_id,contest_effect_id,super_contest_effect_id'),
    read('pokemon_moves','pokemon_id,version_group_id,move_id,pokemon_move_method_id,level,order,enhancement_level'),
    read('version_groups','id,identifier,generation_id,order'),
    read('pokemon_move_methods','id,identifier'),
    read('machines','machine_number,version_group_id,item_id,move_id'),
  ]);
  if (groups.find(([id]) => id === groupId)?.[1] !== group) throw new Error('Unexpected game group');
  const [localPokemon, localMoves] = await prisma.$transaction(async tx => {
    await tx.$executeRaw`SET TRANSACTION READ ONLY`;
    return [await tx.pokemon.findMany({ select: { id: true, name: true, pokedexNumber: true, speciesId: true } }),
      await tx.move.findMany({ select: { id: true, name: true } })];
  }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
  const pokemonByNumber = new Map(localPokemon.map(row => [String(row.pokedexNumber), row]));
  const moveByName = new Map(localMoves.map(row => [row.name, row.id]));
  const pokemonIndex = new Map(snapshotPokemon.map(([id, name, species]) => [id, { name, species: Number(species) }]));
  const moveIndex = new Map(snapshotMoves.map(([id, name]) => [id, name]));
  const methodIndex = new Map(methods.map(([id, name]) => [id, name]));
  const machineIndex = new Map<string, 'tm' | 'hm'>();
  for (const [rawNumber, , , move] of machines.filter(row => row[1] === groupId)) {
    const machine = Number(rawNumber) >= 100 ? 'hm' : 'tm';
    if (machineIndex.has(move) && machineIndex.get(move) !== machine) throw new Error('Conflicting machine classification: ' + move);
    machineIndex.set(move, machine);
  }
  const rows: Row[] = [];
  const unmatched: { sourcePokemonId: string; sourceMoveId: string; reason: string }[] = [];
  let total = 0;
  for (const [sourcePokemonId, version, sourceMoveId, methodId, level, order, enhancement] of sourceRows) {
    if (version !== groupId) continue;
    total++;
    if (enhancement !== '') throw new Error('Unexpected enhancement level in classic group');
    const sourcePokemon = pokemonIndex.get(sourcePokemonId);
    const pokemon = pokemonByNumber.get(sourcePokemonId);
    const moveName = moveIndex.get(sourceMoveId);
    const moveId = moveName ? moveByName.get(moveName) : undefined;
    const method = methodIndex.get(methodId);
    const machine = machineIndex.get(sourceMoveId);
    if (!pokemon || sourcePokemon?.name !== pokemon.name || sourcePokemon.species !== pokemon.speciesId ||
        !moveId || !moveName || !method || (method === 'machine' && machine === undefined)) {
      unmatched.push({ sourcePokemonId, sourceMoveId, reason: 'Unconfirmed Pokémon, move, or method mapping' });
      continue;
    }
    rows.push({ pokemonId: pokemon.id, pokemonNumber: pokemon.pokedexNumber, pokemonName: pokemon.name,
      speciesId: sourcePokemon.species, moveId, moveName,
      method: machine && method === 'machine' ? machine : method,
      level: Number(level), order: order === '' ? null : Number(order) });
  }
  await writePlan(file, { kind, target: databaseTarget(), revision, group, total, rows, unmatched });
}

main().catch(error => {
  console.error(error instanceof Prisma.PrismaClientKnownRequestError ? error.code : error.message);
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
