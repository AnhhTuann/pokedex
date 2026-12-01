import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { Prisma, PrismaClient } from '@prisma/client';
import { requireDisposableDatabase } from '../scripts/data-safety.js';
import type { AbilityLink } from '../scripts/ability-repair-core.js';

const url = process.env.POKEDEX_TEST_DATABASE_URL;
assert.ok(url);
requireDisposableDatabase(url);
const prisma = new PrismaClient({ datasourceUrl: url });

test('additive assignment proposal preserves normal and hidden slots for all reviewed links', async () => {
  try {
    const manifest = JSON.parse(await readFile(new URL('../../docs/batch-2-progress.json', import.meta.url), 'utf8')) as {
      referenceRevision: string;
      abilities: { linksFromEmpty: AbilityLink[] };
    };
    const { referenceRevision, abilities: { linksFromEmpty } } = manifest;
    const stats = { hp: 1, attack: 1, defense: 1, specialAttack: 1, specialDefense: 1, speed: 1 };
    await prisma.pokemon.createMany({
      data: linksFromEmpty.map(({ id, pokedexNumber, name, speciesId }) => ({ id, pokedexNumber, name, speciesId, ...stats })),
    });
    const names = new Set(linksFromEmpty.flatMap(row => row.assignments.map(ability => ability.name)));
    await prisma.ability.createMany({ data: [...names].map(name => ({ name, effect: 'Curated fixture' })) });
    const abilities = new Map((await prisma.ability.findMany()).map(ability => [ability.name, ability.id]));
    const links = linksFromEmpty.flatMap(row => row.assignments.map(assignment => ({
      ...assignment, pokemonId: row.id, abilityId: abilities.get(assignment.name),
    })));
    const insert = Prisma.sql`
      INSERT INTO "PokemonAbilityAssignment" ("pokemonId", "abilityId", "slot", "hidden", "sourceAbilityId", "referenceRevision")
      VALUES ${Prisma.join(links.map(link =>
        Prisma.sql`(${link.pokemonId}, ${link.abilityId}, ${link.slot}, ${link.hidden}, ${link.sourceId}, ${referenceRevision})`))}
      ON CONFLICT ("pokemonId", "slot") WHERE "versionGroupId" IS NULL DO NOTHING
    `;
    assert.equal(await prisma.$executeRaw(insert), 527);
    assert.equal(await prisma.$executeRaw(insert), 0);
    assert.deepEqual(await prisma.$queryRaw`
      SELECT COUNT(DISTINCT "pokemonId")::int AS pokemon,
             COUNT(*) FILTER (WHERE "hidden")::int AS hidden,
             COUNT(*) FILTER (WHERE NOT "hidden")::int AS normal
      FROM "PokemonAbilityAssignment" WHERE "versionGroupId" IS NULL
    `, [{ pokemon: 315, hidden: 130, normal: 397 }]);

    const [first] = links;
    await prisma.$executeRaw`
      INSERT INTO "PokemonAbilityAssignment" ("pokemonId", "abilityId", "slot", "hidden", "sourceAbilityId", "versionGroupId", "referenceRevision")
      VALUES (${first.pokemonId}, ${first.abilityId}, ${first.slot}, ${first.hidden}, ${first.sourceId}, 31, ${referenceRevision})
    `;
    assert.equal(await prisma.pokemon.count({ where: { abilities: { none: {} } } }), 315);
    assert.equal(await prisma.ability.count({ where: { effect: 'Curated fixture' } }), names.size);
  } finally {
    await prisma.$disconnect();
  }
});
