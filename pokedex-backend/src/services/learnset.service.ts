import { getClassicVersionGroup } from '../lib/classic-version-groups.js';
import { prisma } from '../db/prisma.js';
import { readPokemonAliases } from './pokemon-identity.service.js';

export async function getVersionedLearnset(id: number, version: string) {
  const group = getClassicVersionGroup(version);
  if (process.env.POKEDEX_VERSIONED_LEARNSET_READS !== '1' || !group) return null;
  const [coverage] = await prisma.$queryRaw<{ present: boolean }[]>`
    SELECT EXISTS (SELECT 1 FROM "PokemonVersionedMove" WHERE "versionGroup" = ${group}) AS present
  `;
  if (!coverage.present) return null;
  const aliases = await readPokemonAliases();
  const sourceId = aliases.find(row => row.legacyNumber === id)?.canonicalNumber ?? id;
  return prisma.$queryRaw`
    SELECT move."name", learn."learnMethod", learn."levelLearnedAt", learn."sourceOrder"
    FROM "PokemonVersionedMove" learn
    JOIN "Pokemon" pokemon ON pokemon."id" = learn."pokemonId"
    JOIN "Move" move ON move."id" = learn."moveId"
    WHERE pokemon."pokedexNumber" = ${sourceId} AND learn."versionGroup" = ${group}
    ORDER BY learn."levelLearnedAt", learn."sourceOrder" NULLS LAST, move."name", learn."learnMethod"
  `;
}
