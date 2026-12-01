import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Prisma, PrismaClient } from '@prisma/client';
import { inspectIdentityRepair, megaIdentities, repairIdentities } from '../scripts/identity-repair-core.js';
import { requireDisposableDatabase } from '../scripts/data-safety.js';

const url = process.env.POKEDEX_TEST_DATABASE_URL;
assert.ok(url, 'Set POKEDEX_TEST_DATABASE_URL to a fresh disposable PostgreSQL database');
requireDisposableDatabase(url);
const prisma = new PrismaClient({ datasourceUrl: url });
const serializable = { isolationLevel: Prisma.TransactionIsolationLevel.Serializable };

test('targeted identity repairs preserve legacy and canonical IDs and unrelated relationships', async () => {
  try {
    const stats = { hp: 1, attack: 1, defense: 1, specialAttack: 1, specialDefense: 1, speed: 1 };
    const bases = ['pikachu', 'meganium', 'feraligatr', 'phione', 'manaphy', 'emboar', 'togedemaru'];
    await prisma.pokemon.createMany({
      data: [25, 154, 160, 489, 490, 500, 777].map((number, index) => ({
        ...stats, pokedexNumber: number, speciesId: number, name: bases[index],
      })),
    });
    for (const row of megaIdentities) {
      await prisma.pokemon.createMany({
        data: [
          { ...stats, id: row.localId, pokedexNumber: row.legacyId, speciesId: row.speciesId, name: row.name, isDefault: false },
          { ...stats, id: row.canonicalLocalId, pokedexNumber: row.sourceId, speciesId: row.speciesId,
            name: row.name.toLowerCase(), isDefault: false },
        ],
      });
      await prisma.pokemonVariety.createMany({
        data: [
          { id: row.legacyId, pokemonId: row.oldParent, name: row.name, isMega: true },
          { id: row.sourceId, pokemonId: row.speciesId, name: row.name.toLowerCase(), isMega: true },
        ],
      });
    }
    const user = await prisma.user.create({
      data: { username: 'fixture', email: 'fixture@example.invalid', passwordHash: 'fixture' },
    });
    const team = await prisma.team.create({ data: { userId: user.id } });
    const favorite = await prisma.userPokemon.create({ data: { userId: user.id, pokemonId: 1024 } });
    const slot = await prisma.teamSlot.create({ data: { teamId: team.id, pokemonId: 10154, slotOrder: 1 } });
    const unrelated = { id: 263, fromPokemonId: 25, toPokemonId: 160 };
    await prisma.evolution.createMany({
      data: [{ id: 262, fromPokemonId: 489, toPokemonId: 490 }, unrelated],
    });

    const reviewed = await prisma.$transaction(inspectIdentityRepair);
    await prisma.pokemon.update({ where: { id: 1024 }, data: { imageUrl: '/images/edited.webp' } });
    await assert.rejects(prisma.$transaction(tx => repairIdentities(tx, reviewed), serializable), /changed since review/);
    assert.equal((await prisma.pokemonVariety.findUniqueOrThrow({ where: { id: 10154 } })).pokemonId, 777);
    assert.equal(await prisma.evolution.count(), 2);

    const refreshed = await prisma.$transaction(inspectIdentityRepair);
    assert.deepEqual(await prisma.$transaction(tx => repairIdentities(tx, refreshed), serializable),
      { varietiesUpdated: 2, evolutionEdgesRemoved: 1 });
    assert.equal((await prisma.pokemonVariety.findUniqueOrThrow({ where: { id: 10154 } })).pokemonId, 154);
    assert.equal((await prisma.pokemonVariety.findUniqueOrThrow({ where: { id: 10160 } })).pokemonId, 160);
    assert.equal((await prisma.pokemon.findUniqueOrThrow({ where: { id: 1024 } })).imageUrl, '/images/edited.webp');
    assert.deepEqual(await prisma.evolution.findMany(), [unrelated]);
    assert.deepEqual(await prisma.userPokemon.findMany(), [favorite]);
    assert.deepEqual(await prisma.teamSlot.findMany(), [slot]);
    assert.equal(await prisma.pokemon.count(), 13);
    assert.equal(await prisma.pokemonVariety.count(), 6);

    const rerun = await prisma.$transaction(inspectIdentityRepair);
    assert.deepEqual(await prisma.$transaction(tx => repairIdentities(tx, rerun), serializable),
      { varietiesUpdated: 0, evolutionEdgesRemoved: 0 });
  } finally {
    await prisma.$disconnect();
  }
});
