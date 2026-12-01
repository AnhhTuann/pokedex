import { prisma } from '../db/prisma.js';
import { readPokemonAliases } from './pokemon-identity.service.js';

export async function getVersionedLearnset(id: number, version: string) {
  if (process.env.POKEDEX_VERSIONED_LEARNSET_READS !== '1' ||
      !['firered', 'leafgreen'].includes(version.toLowerCase())) return null;
  const aliases = await readPokemonAliases();
  const sourceId = aliases.find(row => row.legacyNumber === id)?.canonicalNumber ?? id;
  return prisma.$queryRaw`
    SELECT move."name", learn."learnMethod", learn."levelLearnedAt", learn."sourceOrder"
    FROM "PokemonVersionedMove" learn
    JOIN "Pokemon" pokemon ON pokemon."id" = learn."pokemonId"
    JOIN "Move" move ON move."id" = learn."moveId"
    WHERE pokemon."pokedexNumber" = ${sourceId} AND learn."versionGroup" = 'firered-leafgreen'
    ORDER BY learn."levelLearnedAt", learn."sourceOrder" NULLS LAST, move."name", learn."learnMethod"
  `;
}
