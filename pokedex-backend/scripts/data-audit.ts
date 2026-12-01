import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { createHash } from 'node:crypto';
import { readFile, writeFile, stat } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import sharp from 'sharp';

const [directory, output, frontend] = process.argv.slice(2);
if (!directory || !output || !frontend) throw new Error('Usage: data:audit <snapshot-directory> <json-report> <Walkthrough.tsx>');
const digest = (data: Buffer) => createHash('sha256').update(data).digest('hex');
const revision = (await readFile(resolve(directory, 'revision'), 'utf8')).trim();
if (!/^[a-f0-9]{40}$/.test(revision)) throw new Error('Expected a full PokéAPI revision');
const sources: Record<string, string> = {};
async function csv(name: string) {
  const input = await readFile(resolve(directory, name + '.csv'));
  sources[name] = digest(input);
  const [header, ...lines] = input.toString().trimEnd().split(/\r?\n/);
  const columns = header.split(',');
  return lines.map((line) => {
    const cells = line.split(',');
    if (cells.length !== columns.length) throw new Error('Unexpected CSV format in ' + name);
    return Object.fromEntries(columns.map((key, i) => [key, cells[i]]));
  });
}
const names = ['pokemon', 'pokemon_species', 'types', 'abilities', 'moves', 'items', 'pokemon_moves',
  'pokemon_move_methods', 'pokemon_forms', 'pokemon_evolution', 'pokemon_dex_numbers', 'pokedexes',
  'encounters', 'location_areas', 'locations', 'versions', 'version_groups'] as const;
const reference = Object.fromEntries(await Promise.all(names.map(async name => [name, await csv(name)] as const))) as Record<typeof names[number], Record<string, string>[]>;
type Source = Record<string, string>;
const lookup = (rows: Source[], field = 'identifier') => new Map(rows.map(row => [row.id, row[field]]));
const identity = (...parts: (string | number | null | undefined)[]) => parts.join('|');
function compare(local: string[], upstream: string[]) {
  const actual = new Set(local);
  const expected = new Set(upstream);
  const missing = [...expected].filter(x => !actual.has(x));
  const unexpected = [...actual].filter(x => !expected.has(x));
  const matched = expected.size - missing.length;
  return { records: local.length, uniqueKeys: actual.size, duplicates: local.length - actual.size,
    expected: expected.size, matched, percentage: expected.size ? Number((100 * matched / expected.size).toFixed(2)) : null,
    missing: missing.length, unexpected: unexpected.length,
    missingKeys: missing.slice(0, 3000), unexpectedKeys: unexpected.slice(0, 3000) };
}
const prisma = new PrismaClient();
const db = await (async () => {
  try {
    return await prisma.$transaction(async tx => {
      await tx.$executeRaw`SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY`;
      await tx.$executeRaw`SET LOCAL statement_timeout = '30s'`;
      return {
        pokemon: await tx.pokemon.findMany({ include: { types: true, abilities: { select: { id: true } } } }),
        varieties: await tx.pokemonVariety.findMany(),
        types: await tx.type.findMany(),
        abilities: await tx.ability.findMany(),
        moves: await tx.move.findMany(),
        items: await tx.item.findMany(),
        learnsets: await tx.pokemonMove.findMany({ include: { move: { select: { name: true } } } }),
        evolution: await tx.evolution.findMany(),
        encounters: await tx.encounter.findMany(),
        dex: await tx.dexEntry.findMany(),
        walkthrough: await tx.$queryRaw<{gameVersion: string; language: string; order: number; titleKey: string; missingContent: boolean; missingSummary: boolean; missingCover: boolean}[]>`
          SELECT "gameVersion", language, "order", md5(lower(trim("chapterTitle"))) AS "titleKey",
            trim(content) = '' AS "missingContent", coalesce(trim(description), '') = '' AS "missingSummary",
            coalesce(trim("coverImage"), '') = '' AS "missingCover" FROM "Walkthrough"`,
        userRelations: await tx.$queryRaw<{favorites: number; orphanFavorites: number; teams: number; orphanTeams: number; slots: number; orphanSlots: number; invalidSlots: number}[]>`
          SELECT
            (SELECT count(*)::int FROM "UserPokemon") AS favorites,
            (SELECT count(*)::int FROM "UserPokemon" f LEFT JOIN "User" u ON f."userId"=u.id LEFT JOIN "Pokemon" p ON f."pokemonId"=p.id WHERE u.id IS NULL OR p.id IS NULL) AS "orphanFavorites",
            (SELECT count(*)::int FROM "Team") AS teams,
            (SELECT count(*)::int FROM "Team" t LEFT JOIN "User" u ON t."userId"=u.id WHERE u.id IS NULL) AS "orphanTeams",
            (SELECT count(*)::int FROM "TeamSlot") AS slots,
            (SELECT count(*)::int FROM "TeamSlot" s LEFT JOIN "Team" t ON s."teamId"=t.id LEFT JOIN "Pokemon" p ON s."pokemonId"=p."pokedexNumber" WHERE t.id IS NULL OR p.id IS NULL) AS "orphanSlots",
            (SELECT count(*)::int FROM "TeamSlot" WHERE "slotOrder" NOT BETWEEN 1 AND 6) AS "invalidSlots"`,
      };
    }, { timeout: 90000 });
  } catch {
    throw new Error('Read-only audit database query failed; check local configuration and schema');
  } finally {
    await prisma.$disconnect();
  }
})();

const sourcePokemon = new Map(reference.pokemon.map(row => [row.id, row]));
const pokemonNumber = new Set(db.pokemon.map(row => row.pokedexNumber));
const pokemonPK = new Set(db.pokemon.map(row => row.id));
const speciesByNumber = new Map(db.pokemon.map(row => [row.pokedexNumber, row.speciesId ?? (row.isDefault ? row.pokedexNumber : undefined)]));
const speciesByPK = new Map(db.pokemon.map(row => [row.id, speciesByNumber.get(row.pokedexNumber)]));
const moveNames = lookup(reference.moves);
const methods = lookup(reference.pokemon_move_methods);
const versions = lookup(reference.versions);
const locations = lookup(reference.locations);
const areas = new Map(reference.location_areas.map(row => [
  row.id, [locations.get(row.location_id), row.identifier, 'area'].filter(Boolean).join('-'),
]));
const dexNames = lookup(reference.pokedexes);
const coverage = {
  species: compare(db.pokemon.filter(x => x.isDefault).map(x => String(x.speciesId ?? x.pokedexNumber)), reference.pokemon_species.map(x => x.id)),
  pokemon: compare(db.pokemon.map(x => String(x.pokedexNumber)), reference.pokemon.map(x => x.id)),
  nonDefaultPokemon: compare(db.pokemon.filter(x => !x.isDefault).map(x => String(x.pokedexNumber)), reference.pokemon.filter(x => x.is_default === '0').map(x => x.id)),
  varieties: compare(db.varieties.map(x => identity(x.id, x.name)), reference.pokemon.filter(x => x.is_default === '0').map(x => identity(x.id, x.identifier))),
  types: compare(db.types.map(x => x.name), reference.types.filter(x => Number(x.id) >= 1 && Number(x.id) <= 18).map(x => x.identifier)),
  abilities: compare(db.abilities.map(x => x.name), reference.abilities.map(x => x.identifier)),
  moves: compare(db.moves.map(x => x.name), reference.moves.map(x => x.identifier)),
  items: compare(db.items.map(x => x.name), reference.items.map(x => x.identifier)),
  evolution: compare(db.evolution.map(x => identity(speciesByNumber.get(x.fromPokemonId), speciesByNumber.get(x.toPokemonId))),
    [...new Set(reference.pokemon_species.filter(x => x.evolves_from_species_id).map(x => identity(x.evolves_from_species_id, x.id)))]),
  learnsets: compare(db.learnsets.map(x => identity(x.pokemonId, x.move.name, x.learnMethod)),
    [...new Set(reference.pokemon_moves.map(x => identity(x.pokemon_id, moveNames.get(x.move_id), methods.get(x.pokemon_move_method_id))))]),
  encounters: compare(db.encounters.map(x => identity(x.pokemonId, x.locationName, x.versionName)),
    [...new Set(reference.encounters.map(x => identity(x.pokemon_id, areas.get(x.location_area_id), versions.get(x.version_id))))]),
  dex: compare(db.dex.map(x => identity(speciesByPK.get(x.pokemonId), x.regionName)),
    [...new Set(reference.pokemon_dex_numbers.map(x => identity(x.species_id, dexNames.get(x.pokedex_id))))]),
};
const missing = (value: string | null) => !value?.trim();
const sourceMoves = new Map(reference.moves.map(row => [row.identifier, row]));
const checks = {
  pokemon: {
    missingDescription: db.pokemon.filter(x => missing(x.description)).length,
    missingCategory: db.pokemon.filter(x => missing(x.category)).length,
    missingHeight: db.pokemon.filter(x => x.height === null).length,
    missingWeight: db.pokemon.filter(x => x.weight === null).length,
    missingAbilityRelation: db.pokemon.filter(x => !x.abilities.length).length,
    invalidStats: db.pokemon.filter(x => [x.hp, x.attack, x.defense, x.specialAttack, x.specialDefense, x.speed].some(stat => stat < 1)).length,
    invalidTypeCount: db.pokemon.filter(x => x.types.length < 1 || x.types.length > 2).length,
    missingExplicitSpeciesId: db.pokemon.filter(x => x.speciesId === null).length,
    sourceSpeciesMismatches: db.pokemon.filter(x => {
      const source = sourcePokemon.get(String(x.pokedexNumber));
      return source && Number(source.species_id) !== speciesByNumber.get(x.pokedexNumber);
    }).map(x => ({pokemonId: x.pokedexNumber, localSpeciesId: speciesByNumber.get(x.pokedexNumber), upstreamSpeciesId: Number(sourcePokemon.get(String(x.pokedexNumber))?.species_id)})),
  },
  varieties: { orphans: db.varieties.filter(x => !pokemonNumber.has(x.pokemonId)).length,
    invalidTypeCount: db.varieties.filter(x => x.types.length < 1 || x.types.length > 2).length },
  abilities: { missingGeneration: db.abilities.filter(x => x.generation === null).length, missingFlavor: db.abilities.filter(x => missing(x.flavorText)).length,
    missingShortEffect: db.abilities.filter(x => missing(x.shortEffect)).length, missingEffect: db.abilities.filter(x => missing(x.effect)).length },
  moves: { missingDescription: db.moves.filter(x => missing(x.description)).length, missingEffect: db.moves.filter(x => missing(x.effect)).length,
    unspecifiedPower: db.moves.filter(x => x.power === null).length, unspecifiedAccuracy: db.moves.filter(x => x.accuracy === null).length,
    missingPowerWhereSourceHasValue: db.moves.filter(x => x.power === null && sourceMoves.get(x.name)?.power).length,
    missingAccuracyWhereSourceHasValue: db.moves.filter(x => x.accuracy === null && sourceMoves.get(x.name)?.accuracy).length,
    invalidAccuracy: db.moves.filter(x => x.accuracy !== null && (x.accuracy < 0 || x.accuracy > 100)).length },
  learnsets: { orphanPokemon: db.learnsets.filter(x => !pokemonNumber.has(x.pokemonId)).length,
    invalidLevel: db.learnsets.filter(x => x.levelLearnedAt < 0 || x.levelLearnedAt > 100).length },
  evolution: { orphans: db.evolution.filter(x => !pokemonNumber.has(x.fromPokemonId) || !pokemonNumber.has(x.toPokemonId)).length,
    selfEdges: db.evolution.filter(x => x.fromPokemonId === x.toPokemonId).length },
  items: { missingFlavor: db.items.filter(x => missing(x.flavorText)).length, missingEffect: db.items.filter(x => missing(x.effect)).length,
    missingCategory: db.items.filter(x => missing(x.category)).length, missingPocket: db.items.filter(x => missing(x.pocket)).length,
    invalidCost: db.items.filter(x => x.cost !== null && x.cost < 0).length },
  encounters: { missingMethod: db.encounters.filter(x => missing(x.method)).length,
    missingMinimum: db.encounters.filter(x => x.minLevel === null).length,
    missingMaximum: db.encounters.filter(x => x.maxLevel === null).length,
    missingChance: db.encounters.filter(x => x.chance === null).length,
    invalidRange: db.encounters.filter(x => (x.minLevel !== null && x.minLevel < 1) || (x.maxLevel !== null && x.maxLevel > 100) ||
      (x.minLevel !== null && x.maxLevel !== null && x.minLevel > x.maxLevel)).length,
    invalidChance: db.encounters.filter(x => x.chance !== null && (x.chance < 0 || x.chance > 100)).length,
    orphans: db.encounters.filter(x => !pokemonNumber.has(x.pokemonId)).length },
  dex: { orphans: db.dex.filter(x => !pokemonPK.has(x.pokemonId)).length, invalidNumber: db.dex.filter(x => x.entryNumber < 1).length },
};

const indexPath = resolve(frontend);
const readerSource = await readFile(indexPath, 'utf8');
const readerOptions = [...readerSource.matchAll(/\bvalue\s*:\s*['"]([a-z0-9-]+)['"]/g)];
const metadataSource = readerOptions.length ? '' : await readFile(resolve(indexPath, '../../App.tsx'), 'utf8');
const reader = [...new Set((readerOptions.length ? readerOptions : [...metadataSource.matchAll(/\bname\s*:\s*['"]([a-z0-9-]+)['"]\s*,\s*label:/g)]).map(x => x[1]))];
const expansionScopes = {
  green: [], 'blue-japan': [], 'the-isle-of-armor': ['sword','shield'], 'the-crown-tundra': ['sword','shield'],
  'the-teal-mask': ['scarlet','violet'], 'the-indigo-disk': ['scarlet','violet'],
  'mochi-mayhem': ['scarlet','violet'], 'mega-dimension': ['legends-za'],
};
const scopes = [...new Set([...reader, ...Object.keys(expansionScopes), ...db.walkthrough.map(x => x.gameVersion)])];
const walkthrough = {
  records: db.walkthrough.length, verifiedChapters: 0, missingContent: db.walkthrough.filter(x => x.missingContent).length,
  missingSummary: db.walkthrough.filter(x => x.missingSummary).length, missingCover: db.walkthrough.filter(x => x.missingCover).length,
  otherLanguages: db.walkthrough.filter(x => !['vi', 'en'].includes(x.language)).length,
  scopes: scopes.map(game => {
    const groups = Object.fromEntries(['vi', 'en'].map(language => {
      const rows = db.walkthrough.filter(x => x.gameVersion === game && x.language === language);
      const orders = rows.map(x => x.order);
      return [language, { count: rows.length,
        duplicatePositions: orders.length - new Set(orders).size,
        duplicateTitles: rows.length - new Set(rows.map(x => x.titleKey)).size,
        invalidOrder: orders.filter(x => x < 1).length,
        orders: [...new Set(orders)].sort((a, b) => a - b),
      }];
    }));
    return { game, visibleInReader: reader.includes(game), ...groups };
  }),
  expansionScopes,
};

const assetRoot = resolve('public/images');
const assetResults = new Map<string, Promise<{status: string; hash?: string}>>();
function inspectAsset(url: string) {
  const cached = assetResults.get(url);
  if (cached) return cached;
  const result = (async () => {
    if (!url.startsWith('/images/')) {
      try {
        const parsed = new URL(url);
        return { status: parsed.protocol === 'https:' && !parsed.username && !parsed.password ? 'remoteUnverified' : 'invalidUrl' };
      } catch { return { status: 'invalidUrl' }; }
    }
    const path = resolve(assetRoot, url.slice('/images/'.length));
    if (!path.startsWith(assetRoot + sep)) return { status: 'invalidUrl' };
    try {
      if (!(await stat(path)).size) return { status: 'zeroBytes' };
      const bytes = await readFile(path);
      const image = sharp(bytes);
      const metadata = await image.metadata();
      await image.stats();
      if (path.endsWith('.webp') && metadata.format !== 'webp') return { status: 'incorrectFormat' };
      return { status: 'validLocal', hash: digest(bytes) };
    } catch (error) {
      return { status: (error as NodeJS.ErrnoException).code === 'ENOENT' ? 'missingFile' : 'unreadable' };
    }
  })();
  assetResults.set(url, result);
  return result;
}
async function auditAssets(rows: { key: string | number; url: string | null }[]) {
  const counts: Record<string, number> = {};
  const issues: { key: string | number; status: string }[] = [];
  const hashes = new Map<string, Set<string>>();
  let cursor = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (cursor < rows.length) {
      const { key, url } = rows[cursor++];
      const {status, hash} = url ? await inspectAsset(url) : {status: 'missingReference'};
      counts[status] = (counts[status] ?? 0) + 1;
      if (status !== 'validLocal' && status !== 'remoteUnverified') issues.push({key, status});
      if (hash && url) {
        const paths = hashes.get(hash) ?? new Set<string>();
        paths.add(url);
        hashes.set(hash, paths);
      }
    }
  }));
  return { counts, issues: issues.sort((a,b) => String(a.key).localeCompare(String(b.key))),
    byteDuplicateGroups: [...hashes.values()].filter(x => x.size > 1).length };
}
const assets = {
  pokemon: await auditAssets(db.pokemon.map(x => ({key: x.pokedexNumber, url: x.imageUrl}))),
  pokemonShiny: await auditAssets(db.pokemon.map(x => ({key: x.pokedexNumber, url: x.shinyImageUrl}))),
  variety: await auditAssets(db.varieties.map(x => ({key: x.id, url: x.imageUrl}))),
  varietyShiny: await auditAssets(db.varieties.map(x => ({key: x.id, url: x.shinyImageUrl}))),
  pokemonWebpCandidates: await auditAssets(db.pokemon.map(x => ({key: x.pokedexNumber, url: '/images/pokemon/normal/' + x.name + '.webp'}))),
  shinyWebpCandidates: await auditAssets(db.pokemon.map(x => ({key: x.pokedexNumber, url: '/images/pokemon/shiny/' + x.name + '.webp'}))),
  item: await auditAssets(db.items.map(x => ({key: x.name, url: x.spriteUrl}))),
};
await writeFile(output, JSON.stringify({
  checkedAt: new Date().toISOString(), databaseEnvironment: new URL(process.env.DATABASE_URL ?? '').hostname.match(/^(localhost|127\.0\.0\.1|\[::1\])$/) ? 'loopback' : 'remote',
  reference: { repository: 'https://github.com/PokeAPI/pokeapi', revision, sha256: sources,
    pokemonFormRecords: reference.pokemon_forms.length, evolutionConditionRecords: reference.pokemon_evolution.length,
    learnsetRowsBeforeProjection: reference.pokemon_moves.length, encounterRowsBeforeProjection: reference.encounters.length },
  recordCounts: Object.fromEntries(Object.entries(db).filter(([name]) => name !== 'userRelations').map(([name, rows]) => [name, rows.length])),
  coverage, checks, assets, walkthrough, userRelations: db.userRelations[0],
}, null, 2) + '\n');
