import { prisma } from '../db/prisma.js';

type CriterionValue = string | number | boolean | { id: number; name: string };
type Condition = {
  sourceId: number; fromId: number; toId: number; trigger: string; sourceVersionGroup: string;
  criteria: Record<string, CriterionValue>;
};

export async function readEvolutionConditions(speciesId: number) {
  if (process.env.POKEDEX_EVOLUTION_CONDITION_READS !== '1') return null;
  const rows = await prisma.$queryRaw<Condition[]>`
    SELECT condition."sourceId", origin."pokedexNumber" AS "fromId", target."pokedexNumber" AS "toId",
           condition."trigger", condition."sourceVersionGroup", condition."criteria"
    FROM "PokemonEvolutionCondition" condition
    JOIN "Pokemon" origin ON origin."id" = condition."fromPokemonId"
    JOIN "Pokemon" target ON target."id" = condition."toPokemonId"
    WHERE condition."chainSourceId" IN (
      SELECT linked."chainSourceId"
      FROM "PokemonEvolutionCondition" linked
      JOIN "Pokemon" species ON species."id" IN (linked."fromPokemonId", linked."toPokemonId")
      WHERE species."pokedexNumber" = ${speciesId}
    )
    ORDER BY condition."sourceId"
  `;
  return rows.map(row => ({
    ...row,
    criteria: Object.entries(row.criteria).map(([key, value]) => ({
      key,
      value: typeof value === 'object' ? (value.name || '#' + value.id) : String(value),
      externalId: typeof value === 'object' ? value.id : null,
    })),
  }));
}
