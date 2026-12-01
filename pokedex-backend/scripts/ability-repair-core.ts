import { slug } from './data-safety.js';

export function catalogRows(csv: string, header: string) {
  const [actual, ...rows] = csv.trim().split(/\r?\n/);
  if (actual !== header) throw new Error('Unexpected snapshot CSV header');
  const width = header.split(',').length;
  return rows.map(row => {
    const cells = row.split(',');
    if (cells.length !== width) throw new Error('Unexpected snapshot CSV row');
    return cells;
  });
}
function id(value: string) {
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < 1) throw new Error('Invalid snapshot ID');
  return number;
}
export function abilityCatalog(csv: string) {
  const result = new Map<string, {sourceId: number; generation: number; mainSeries: boolean}>();
  const sourceIds = new Set<number>();
  for (const [source, name, generation, main] of catalogRows(csv, 'id,identifier,generation_id,is_main_series')) {
    const sourceId = id(source);
    if (sourceIds.has(sourceId) || result.has(name) || !slug.test(name) || !['0', '1'].includes(main)) {
      throw new Error('Duplicate or invalid ability identity');
    }
    sourceIds.add(sourceId);
    result.set(name, {sourceId, generation: id(generation), mainSeries: main === '1'});
  }
  return result;
}

type PokemonRow = { id: number; pokedexNumber: number; speciesId: number | null; name: string };
export type AbilityLink = PokemonRow & { assignments: {name: string; sourceId: number; hidden: boolean; slot: number}[] };

export function planAbilityLinks(local: PokemonRow[], pokemonCsv: string, relationCsv: string,
  abilities: ReturnType<typeof abilityCatalog>, available: ReadonlySet<string>) {
  const source = new Map(catalogRows(pokemonCsv, 'id,identifier,species_id,height,weight,base_experience,order,is_default')
    .map(([number, name, species]) => [id(number), {name, species: id(species)}]));
  const names = new Map([...abilities].map(([name, details]) => [details.sourceId, name]));
  const assignments = new Map<number, AbilityLink['assignments']>();
  for (const [pokemon, ability, hidden, slot] of catalogRows(relationCsv, 'pokemon_id,ability_id,is_hidden,slot')) {
    const pokemonId = id(pokemon);
    const sourceId = id(ability);
    const name = names.get(sourceId);
    if (!name || !source.has(pokemonId) || !['0', '1'].includes(hidden)) throw new Error('Unresolved snapshot ability relation');
    const rows = assignments.get(pokemonId) ?? [];
    const position = id(slot);
    if (rows.some(row => row.slot === position)) throw new Error('Duplicate ability slot in snapshot');
    rows.push({name, sourceId, hidden: hidden === '1', slot: position});
    assignments.set(pokemonId, rows);
  }
  const links: AbilityLink[] = [];
  const deferred: (PokemonRow & {reason: string})[] = [];
  for (const row of local) {
    const match = source.get(row.pokedexNumber);
    const entries = assignments.get(row.pokedexNumber);
    if (!match || match.name !== row.name || match.species !== row.speciesId) {
      deferred.push({...row, reason: 'unverified-pokemon-identity'});
    } else if (!entries?.length) {
      deferred.push({...row, reason: 'no-source-assignments'});
    } else if (entries.some(entry => !available.has(entry.name))) {
      deferred.push({...row, reason: 'unavailable-ability'});
    } else {
      links.push({...row, assignments: entries.sort((a, b) => a.slot - b.slot)});
    }
  }
  return {links, deferred};
}
