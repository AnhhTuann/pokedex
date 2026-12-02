import { Prisma } from '@prisma/client';
import { versionedMoveJoin } from './game-data.service.js';
import { getClassicVersionGroup, getVersionsForGroups } from '../lib/classic-version-groups.js';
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
  const props = process.env.POKEDEX_GAME_DATA_READS === '1'
    ? Prisma.sql`history.properties || jsonb_build_object('referenceRevision', history."referenceRevision", 'versionGroup', history."versionGroup")`
    : Prisma.sql`NULL::jsonb`;
  return prisma.$queryRaw`
    SELECT move."name", learn."learnMethod", learn."levelLearnedAt", learn."sourceOrder",
           (to_jsonb(learn)->>'enhancementLevel')::int AS "enhancementLevel", ${props} AS "versionProperties"
    FROM "PokemonVersionedMove" learn
    JOIN "Pokemon" pokemon ON pokemon."id" = learn."pokemonId"
    JOIN "Move" move ON move."id" = learn."moveId"
    ${versionedMoveJoin()}
    WHERE pokemon."pokedexNumber" = ${sourceId} AND learn."versionGroup" = ${group}
    ORDER BY learn."levelLearnedAt", learn."sourceOrder" NULLS LAST, move."name", learn."learnMethod"
  `;
}


export async function getLearnsetVersions(id: number) {
  if (process.env.POKEDEX_VERSIONED_LEARNSET_READS !== '1') return [];
  const aliases = await readPokemonAliases();
  const number = aliases.find(row => row.legacyNumber === id)?.canonicalNumber ?? id;
  const rows = await prisma.$queryRaw<{ versionGroup: string }[]>`
    SELECT DISTINCT learn."versionGroup" FROM "PokemonVersionedMove" learn
    JOIN "Pokemon" pokemon ON pokemon.id = learn."pokemonId" WHERE pokemon."pokedexNumber" = ${number}
  `;
  return getVersionsForGroups(new Set(rows.map(row => row.versionGroup)));
}
