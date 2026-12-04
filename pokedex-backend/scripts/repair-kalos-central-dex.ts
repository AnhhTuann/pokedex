import { Prisma, PrismaClient } from '@prisma/client';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { catalogRows } from './ability-repair-core.js';
import { hash, requireDisposableDatabase, requireReviewedPlan, writePlan } from './data-safety.js';
import { revision } from './move-sync-core.js';

const regionName = 'kalos-central';
const kind = 'kalos-central-dex-repair-v1';
const prisma = new PrismaClient();

const files = {
  pokedexes: 'aa6570e15092f80750431a59a8712410cc114d74ffffb75b3334df64b33b3d07',
  pokemon_dex_numbers: 'b8fe3353eec2b0ba4fc37e07e94ffa9f33ce96a7f9856c643a18b3ad518cd393',
};
// Legacy Legends: Z-A seed wrote these species into the X/Y Kalos Central dex in this order.
const legacySpecies = [152, 153, 154, 498, 499, 500, 158, 159, 160, 1, 2, 3, 4, 5, 6, 7, 8, 9, 25, 26, 658, 718];
const pokemonSelect = { name: true, speciesId: true, pokedexNumber: true, isDefault: true, regionalDexes: true } as const;

type State = { entryNumber: number | null; regionalDexes: string[] };
type Repair = { entryId: number; pokemonId: number; speciesId: number; name: string; before: State; after: State };
type Plan = { kind: string; target: string; revision: string; rows: Repair[] };

async function readSource(directory: string, file: keyof typeof files, header: string) {
  const content = await readFile(join(directory, file + '.csv'), 'utf8');
  if (hash(content) !== files[file]) throw new Error('Unexpected pinned snapshot hash for ' + file);
  return catalogRows(content, header);
}

async function dryRun(file: string, directory: string, target: string) {
  const [pokedexes, numbers] = await Promise.all([
    readSource(directory, 'pokedexes', 'id,region_id,identifier,is_main_series'),
    readSource(directory, 'pokemon_dex_numbers', 'species_id,pokedex_id,pokedex_number'),
  ]);
  const dexId = pokedexes.find(([, , name]) => name === regionName)?.[0];
  if (!dexId) throw new Error('Kalos Central is missing from the pinned snapshot');
  const expected = new Map(numbers.filter(([, id]) => id === dexId)
    .map(([speciesId, , number]) => [Number(speciesId), Number(number)]));
  const entries = await prisma.dexEntry.findMany({
    where: { regionName },
    include: { pokemon: { select: pokemonSelect } },
    orderBy: { id: 'asc' },
  });
  const rows: Repair[] = [];
  const unchanged = new Set<number>();
  for (const entry of entries) {
    const pokemon = entry.pokemon;
    const speciesId = pokemon.speciesId;
    if (!pokemon.isDefault || speciesId !== pokemon.pokedexNumber || !pokemon.regionalDexes.includes(regionName)) {
      throw new Error('Unexpected local identity or membership for DexEntry ' + entry.id);
    }
    const entryNumber = expected.get(speciesId) ?? null;
    if (entry.entryNumber === entryNumber) {
      unchanged.add(speciesId);
      continue;
    }
    if (entry.entryNumber !== legacySpecies.indexOf(speciesId) + 1 || !legacySpecies.includes(speciesId)) {
      throw new Error('Unexpected existing Kalos Central value for DexEntry ' + entry.id);
    }
    if (entryNumber !== null) unchanged.add(speciesId);
    rows.push({
      entryId: entry.id,
      pokemonId: entry.pokemonId,
      speciesId,
      name: pokemon.name,
      before: { entryNumber: entry.entryNumber, regionalDexes: pokemon.regionalDexes },
      after: {
        entryNumber,
        regionalDexes: entryNumber === null ? pokemon.regionalDexes.filter(name => name !== regionName) : pokemon.regionalDexes,
      },
    });
  }
  if (unchanged.size !== expected.size) throw new Error('The projected result does not cover the pinned Kalos Central dex');
  return writePlan(file, { kind, target, revision, rows } satisfies Plan);
}

function sameState(left: State, right: State) {
  return left.entryNumber === right.entryNumber &&
    left.regionalDexes.length === right.regionalDexes.length &&
    left.regionalDexes.every((region, index) => right.regionalDexes[index] === region);
}

async function apply(plan: Plan, rollback: boolean) {
  const from = rollback ? 'after' : 'before';
  const to = rollback ? 'before' : 'after';
  return prisma.$transaction(async tx => {
    let written = 0;
    for (const row of plan.rows) {
      const [pokemon, entry] = await Promise.all([
        tx.pokemon.findUnique({ where: { id: row.pokemonId }, select: pokemonSelect }),
        tx.dexEntry.findUnique({ where: { pokemonId_regionName: { pokemonId: row.pokemonId, regionName } } }),
      ]);
      if (!pokemon?.isDefault || pokemon.speciesId !== row.speciesId || pokemon.pokedexNumber !== row.speciesId ||
          pokemon.name !== row.name || (entry && entry.id !== row.entryId)) {
        throw new Error('Identity changed for reviewed DexEntry ' + row.entryId);
      }
      const current = { entryNumber: entry?.entryNumber ?? null, regionalDexes: pokemon.regionalDexes };
      if (sameState(current, row[to])) continue;
      if (!sameState(current, row[from])) throw new Error('State changed for reviewed DexEntry ' + row.entryId);
      const wanted = row[to];
      if (wanted.entryNumber === null) {
        await tx.dexEntry.delete({ where: { id: row.entryId } });
      } else if (entry) {
        await tx.dexEntry.update({ where: { id: row.entryId }, data: { entryNumber: wanted.entryNumber } });
      } else {
        await tx.dexEntry.create({ data: { id: row.entryId, pokemonId: row.pokemonId, regionName, entryNumber: wanted.entryNumber } });
      }
      if (current.entryNumber === null || wanted.entryNumber === null) {
        await tx.pokemon.update({ where: { id: row.pokemonId }, data: { regionalDexes: wanted.regionalDexes } });
      }
      written++;
    }
    return written;
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 30000 });
}

async function main() {
  const target = requireDisposableDatabase();
  const [mode, file, argument] = process.argv.slice(2);
  if (!file || !argument) throw new Error('Pass --dry-run <plan> <snapshot directory> or --apply/--rollback <plan> <sha256>');
  if (mode === '--dry-run') return dryRun(file, argument, target);
  if (mode !== '--apply' && mode !== '--rollback') throw new Error('Invalid repair mode');
  const raw = await readFile(file, 'utf8');
  const plan = JSON.parse(raw) as Plan;
  requireReviewedPlan(raw, argument, plan.target);
  if (plan.kind !== kind || plan.revision !== revision || !Array.isArray(plan.rows)) throw new Error('Invalid Kalos Central repair plan');
  const written = await apply(plan, mode === '--rollback');
  console.log(JSON.stringify({ mode, reviewed: plan.rows.length, written }));
}

main().catch(error => {
  console.error(error instanceof Prisma.PrismaClientKnownRequestError ? error.code : error.message);
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
