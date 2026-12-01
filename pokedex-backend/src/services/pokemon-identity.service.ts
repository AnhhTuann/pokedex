import { prisma } from '../db/prisma.js';

type PublicAlias = {
  legacyLocalId: number; legacyNumber: number; canonicalNumber: number;
  canonicalImage: string | null; canonicalShinyImage: string | null;
};

export async function readPokemonAliases(): Promise<PublicAlias[]> {
  if (process.env.POKEDEX_CANONICAL_READS !== '1') return [];
  return prisma.$queryRaw<PublicAlias[]>`
    SELECT legacy."id" AS "legacyLocalId", legacy."pokedexNumber" AS "legacyNumber",
           canonical."pokedexNumber" AS "canonicalNumber",
           canonical."imageUrl" AS "canonicalImage", canonical."shinyImageUrl" AS "canonicalShinyImage"
    FROM "PokemonLegacyAlias" alias
    JOIN "Pokemon" legacy ON legacy."id" = alias."legacyPokemonId"
    JOIN "Pokemon" canonical ON canonical."id" = alias."canonicalPokemonId"
  `;
}

type AbilityAssignment = {
  name: string; slot: number; hidden: boolean; generation: number | null;
  flavorText: string | null; shortEffect: string | null; effect: string | null;
};

export async function readPokemonAbilityAssignments(pokemonId: number): Promise<AbilityAssignment[]> {
  if (process.env.POKEDEX_ABILITY_ASSIGNMENT_READS !== '1') return [];
  return prisma.$queryRaw<AbilityAssignment[]>`
    SELECT ability."name", assignment."slot", assignment."hidden", ability."generation",
           ability."flavorText", ability."shortEffect", ability."effect"
    FROM "PokemonAbilityAssignment" assignment
    JOIN "Ability" ability ON ability."id" = assignment."abilityId"
    WHERE assignment."pokemonId" = ${pokemonId} AND assignment."versionGroupId" IS NULL
    ORDER BY assignment."slot"
  `;
}

export async function readPokemonSourceId(pokemonId: number): Promise<number | undefined> {
  if (process.env.POKEDEX_CANONICAL_READS !== '1') return undefined;
  const [mapping] = await prisma.$queryRaw<{ externalId: number }[]>`
    SELECT "externalId" FROM "PokemonSourceIdentity"
    WHERE "pokemonId" = ${pokemonId} AND "namespace" = 'pokemon'
    ORDER BY "externalId" LIMIT 1
  `;
  return mapping?.externalId;
}
