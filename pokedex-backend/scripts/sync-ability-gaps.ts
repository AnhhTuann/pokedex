import 'dotenv/config';
import { Prisma, PrismaClient } from '@prisma/client';
import { resolve } from 'node:path';
import { abilityCatalog, planAbilityLinks, type AbilityLink } from './ability-repair-core.js';
import { readFile } from 'node:fs/promises';
import { databaseTarget, hash, requireReviewedPlan, writePlan } from './data-safety.js';

const textKeys = ['flavorText', 'shortEffect', 'effect'] as const;
const keys = ['generation', ...textKeys] as const;
type Fields = { generation: number | null; flavorText: string | null; shortEffect: string | null; effect: string | null };
type Row = { id: number | null; name: string; sourceId: number; before: Partial<Fields>; values: Partial<Fields>; unavailable: string[]; status: 'checked' | 'fetchFailed' };
type Plan = { kind: 'ability-gaps'; target: string; catalogHash: string; rows: Row[]; links?: AbilityLink[]; scope?: string };
const generations = ['i','ii','iii','iv','v','vi','vii','viii','ix'];
const present = (value: string | number | null | undefined) => typeof value === 'string' ? Boolean(value.trim()) : value != null;
function clean(value: unknown) {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() || null : null;
}

async function fetchAbility(sourceId: number, name: string): Promise<Fields> {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch('https://pokeapi.co/api/v2/ability/' + sourceId, {
        signal: AbortSignal.timeout(10000), redirect: 'error',
      });
      if (!response.ok) throw new Error('Ability request failed');
      const data = await response.json();
      if (data.id !== sourceId || data.name !== name) throw new Error('Ability identity mismatch');
      const effect = data.effect_entries?.find((entry: {language: {name: string}}) => entry.language.name === 'en');
      const flavor = data.flavor_text_entries?.findLast((entry: {language: {name: string}; flavor_text: string}) =>
        entry.language.name === 'en' && clean(entry.flavor_text));
      const generation = generations.indexOf(String(data.generation?.name).replace(/^generation-/, '')) + 1;
      return { generation: generation || null, shortEffect: clean(effect?.short_effect), effect: clean(effect?.effect), flavorText: clean(flavor?.flavor_text) };
    } catch (error) {
      if (attempt === 2) throw error;
      await new Promise(resolve => setTimeout(resolve, 400 * 2 ** attempt));
    }
  }
}

const prisma = new PrismaClient();
async function main() {
  const [mode, file, argument, relationsDirectory] = process.argv.slice(2);
  if (!file || !argument) throw new Error('Usage: data:abilities -- --dry-run <plan.json> <abilities.csv> [snapshot-directory] or --apply <plan.json> <sha256>');
  if (mode === '--apply') {
    const document = await readFile(file, 'utf8');
    const plan = JSON.parse(document) as Plan;
    requireReviewedPlan(document, argument, plan.target);
    if (plan.kind !== 'ability-gaps' || !Array.isArray(plan.rows) || plan.rows.some(row => row.status !== 'checked')) {
      throw new Error('Review a complete ability plan before applying');
    }
    const changed = await prisma.$transaction(async tx => {
      let filled = 0;
      let created = 0;
      let linked = 0;
      for (const row of plan.rows) {
        const current = await tx.ability.findUnique({ where: row.id === null ? {name: row.name} : {id: row.id} });
        if ((!current && row.id !== null) || (current && current.name !== row.name)) throw new Error('Ability identity changed since review');
        if (row.id === null && current) continue;
        const data: Partial<Fields> = {};
        for (const key of textKeys) {
          const value = row.values[key];
          if (typeof value === 'string' && value.trim() && !present(current?.[key])) data[key] = value;
        }
        const generation = row.values.generation;
        if (typeof generation === 'number' && Number.isInteger(generation) && generation >= 1 && generation <= 9 && current?.generation == null) {
          data.generation = generation;
        }
        if (!current) {
          await tx.ability.create({data: {name: row.name, ...data}});
          created++;
        } else if (Object.keys(data).length) {
          await tx.ability.update({ where: { id: current.id }, data });
          filled += Object.keys(data).length;
        }
      }
      for (const row of plan.links ?? []) {
        const pokemon = await tx.pokemon.findUnique({where: {id: row.id}, include: {abilities: {select: {name: true}}}});
        if (!pokemon || pokemon.name !== row.name || pokemon.speciesId !== row.speciesId ||
            pokemon.pokedexNumber !== row.pokedexNumber) throw new Error('Pokémon identity changed since review');
        const desired = new Set(row.assignments.map(assignment => assignment.name));
        if (pokemon.abilities.length) {
          if (pokemon.abilities.length !== desired.size || pokemon.abilities.some(ability => !desired.has(ability.name))) {
            throw new Error('Pokémon ability assignments changed since review');
          }
          continue;
        }
        await tx.pokemon.update({where: {id: row.id}, data: {abilities: {connect: [...desired].map(name => ({name}))}}});
        linked++;
      }
      return {filledFields: filled, createdAbilities: created, linkedPokemon: linked};
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 60000 });
    console.log(JSON.stringify(changed));
    return;
  }
  if (mode !== '--dry-run') throw new Error('Specify --dry-run or --apply');
  const csv = await readFile(argument, 'utf8');
  const source = abilityCatalog(csv);
  const [local, withoutAbilities] = await prisma.$transaction(async tx => {
    await tx.$executeRaw`SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY`;
    return [await tx.ability.findMany({orderBy: {id: 'asc'}}), relationsDirectory
      ? await tx.pokemon.findMany({where: {abilities: {none: {}}}, orderBy: {pokedexNumber: 'asc'},
        select: {id: true, pokedexNumber: true, name: true, speciesId: true}}) : []] as const;
  });
  const localNames = new Set(local.map(row => row.name));
  const missingCatalog = [...source].filter(([name]) => !localNames.has(name));
  const eligible = relationsDirectory ? missingCatalog.filter(([, value]) => value.mainSeries) : [];
  const pokemonCsv = relationsDirectory ? await readFile(resolve(relationsDirectory, 'pokemon.csv'), 'utf8') : '';
  const relationsCsv = relationsDirectory ? await readFile(resolve(relationsDirectory, 'pokemon_abilities.csv'), 'utf8') : '';
  const revision = relationsDirectory ? (await readFile(resolve(relationsDirectory, 'revision'), 'utf8')).trim() : undefined;
  if (revision && !/^[a-f0-9]{40}$/.test(revision)) throw new Error('Invalid snapshot revision');
  const relationshipPlan = relationsDirectory ? planAbilityLinks(withoutAbilities, pokemonCsv, relationsCsv, source,
    new Set([...localNames, ...eligible.map(([name]) => name)])) : {links: [], deferred: []};
  const scope = relationsDirectory ? 'catalog-and-links' : 'metadata-only';
  const target = databaseTarget();
  const catalogHash = hash(csv);
  const relationHashes = relationsDirectory ? {pokemon: hash(pokemonCsv), pokemonAbilities: hash(relationsCsv)} : undefined;
  const checkpoint = file + '.checkpoint';
  const previous = await readFile(checkpoint, 'utf8').then(value => JSON.parse(value) as Plan).catch(error => {
    if (error.code === 'ENOENT') return undefined;
    throw error;
  });
  if (previous && (previous.kind !== 'ability-gaps' || previous.target !== target || previous.catalogHash !== catalogHash || previous.scope !== scope)) {
    throw new Error('Checkpoint identity differs; use a new plan path');
  }
  const cached = new Map(previous?.rows.filter(row => row.status === 'checked').map(row => [row.name, row]));
  const gaps = [...local.filter(row => keys.some(key => !present(row[key])) && source.has(row.name)),
    ...eligible.map(([name]) => ({id: null, name, generation: null, flavorText: null, shortEffect: null, effect: null}))];
  const rows: Row[] = [];
  for (let offset = 0; offset < gaps.length; offset += 4) {
    const batch = await Promise.all(gaps.slice(offset, offset + 4).map(async row => {
      const {sourceId, generation} = source.get(row.name)!;
      const previousRow = cached.get(row.name);
      if (previousRow?.id === row.id && previousRow.sourceId === sourceId &&
          keys.every(key => present(row[key]) || key in previousRow.values || previousRow.unavailable.includes(key))) return previousRow;
      const missing = keys.filter(key => !present(row[key]));
      const before = Object.fromEntries(missing.map(key => [key, row[key]]));
      const base = {id: row.id, name: row.name, sourceId, before};
      try {
        const upstream = await fetchAbility(sourceId, row.name);
        if (upstream.generation !== generation) throw new Error('Ability generation differs from pinned catalog');
        const values = Object.fromEntries(missing.filter(key => present(upstream[key])).map(key => [key, upstream[key]]));
        return {...base, values, unavailable: missing.filter(key => !present(upstream[key])), status: 'checked' as const};
      } catch {
        return {...base, values: {}, unavailable: missing, status: 'fetchFailed' as const};
      }
    }));
    rows.push(...batch);
    await writePlan(checkpoint, {kind: 'ability-gaps', target, scope, catalogHash, rows: [
      ...rows, ...[...cached.values()].filter(row => !rows.some(current => current.name === row.name)),
    ]});
  }
  await writePlan(file, {kind: 'ability-gaps', target, scope, catalogHash, revision, relationHashes, rows,
    links: relationshipPlan.links, deferredLinks: relationshipPlan.deferred,
    excludedCatalog: missingCatalog.filter(([, value]) => !value.mainSeries).map(([name, value]) => ({name, ...value})),
    unmatchedSlugs: local.filter(row => !source.has(row.name)).map(row => row.name),
  });
}
main().catch(error => {
  console.error(error instanceof Prisma.PrismaClientKnownRequestError || error instanceof Prisma.PrismaClientInitializationError
    ? 'Database operation failed. Check local configuration.' : (error as Error).message);
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
