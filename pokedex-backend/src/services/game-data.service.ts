import { Prisma } from '@prisma/client';
import { prisma } from '../db/prisma.js';
import { classicVersionGroups, getClassicVersionGroup } from '../lib/classic-version-groups.js';
import { abilityMechanics, heldItemMechanics } from '../lib/game-mechanics.js';
import { readPokemonAliases } from './pokemon-identity.service.js';

type Evidence = 'supported' | 'unsupported' | 'unknown';

export async function readMoveProperties(name: string, version: string) {
  const group = getClassicVersionGroup(version);
  if (!group || process.env.POKEDEX_GAME_DATA_READS !== '1') return null;
  const [row] = await prisma.$queryRaw<{ properties: Record<string, unknown>; referenceRevision: string }[]>`
    SELECT history.properties, history."referenceRevision" FROM "MoveVersionProperties" history
    JOIN "Move" move ON move.id = history."moveId"
    WHERE move.name = ${name} AND history."versionGroup" = ${group}
  `;
  return row ? { ...row.properties, referenceRevision: row.referenceRevision, versionGroup: group } : null;
}

export async function readItemPrices(id: number) {
  if (process.env.POKEDEX_GAME_DATA_READS !== '1') return [];
  return prisma.$queryRaw`
    SELECT "versionGroup", currency, "purchasePrice", "sellPrice", "referenceRevision",
           CASE WHEN "purchaseState" = 'not-listed' THEN 'non-purchasable' ELSE "purchaseState" END AS "purchaseState"
    FROM "ItemVersionPrice" WHERE "itemId" = ${id} ORDER BY "versionGroup", currency
  `;
}

export async function readTeamGameEvidence(id: number, version: string, item?: string) {
  const versionName = version.toLowerCase();
  const group = getClassicVersionGroup(versionName);
  const empty = { pokemon: 'unknown', form: 'unknown', abilityMechanic: 'unknown', abilities: [], moves: [], heldItem: 'unknown' };
  if (!group || process.env.POKEDEX_GAME_DATA_READS !== '1') return empty;
  const aliases = await readPokemonAliases();
  const number = aliases.find(row => row.legacyNumber === id)?.canonicalNumber ?? id;
  const pokemon = await prisma.pokemon.findUnique({
    where: { pokedexNumber: number }, select: { id: true, speciesId: true },
  });
  if (!pokemon) return empty;
  const groupId = Number(classicVersionGroups[group]);
  const abilityMechanic = abilityMechanics(group);
  const [encounter, abilities, moves, itemEvidence] = await Promise.all([
    process.env.POKEDEX_VERSIONED_ENCOUNTER_READS === '1' ? prisma.$queryRaw<{ form: boolean; species: boolean }[]>`
      SELECT EXISTS (SELECT 1 FROM "VersionedEncounter" WHERE "pokemonId" = ${pokemon.id} AND "versionName" = ${versionName}) AS form,
             EXISTS (SELECT 1 FROM "VersionedEncounter" e JOIN "Pokemon" p ON p.id = e."pokemonId"
               WHERE p."speciesId" = ${pokemon.speciesId} AND e."versionName" = ${versionName}) AS species
    ` : [],
    abilityMechanic === 'supported' ? prisma.$queryRaw<{ name: string; slot: number; hidden: boolean }[]>`
      SELECT a.name, link.slot, link.hidden FROM "PokemonAbilityAssignment" link
      JOIN "Ability" a ON a.id = link."abilityId" WHERE link."pokemonId" = ${pokemon.id}
      AND link."versionGroupId" = ${groupId} ORDER BY link.slot
    ` : [],
    prisma.$queryRaw<{ name: string }[]>`
      SELECT DISTINCT move.name FROM "PokemonVersionedMove" learn JOIN "Move" move ON move.id = learn."moveId"
      WHERE learn."pokemonId" = ${pokemon.id} AND learn."versionGroup" = ${group}
        AND learn."learnMethod" IN ('level-up','egg','tutor','machine','tm','hm','tr','reminder')
      ORDER BY move.name
    `,
    item ? prisma.$queryRaw<{ keyItem: boolean; held: boolean }[]>`
      SELECT COALESCE(i.pocket IN ('key', 'key-items'), false) AS "keyItem", EXISTS (
        SELECT 1 FROM "ItemVersionHeldEvidence" WHERE "itemId" = i.id AND "versionName" = ${versionName}
      ) AS held FROM "Item" i WHERE i.name = ${item}
    ` : [],
  ]);
  const heldItem: Evidence = heldItemMechanics(group) === 'unsupported' || itemEvidence[0]?.keyItem
    ? 'unsupported' : itemEvidence[0]?.held ? 'supported' : 'unknown';
  return {
    pokemon: encounter[0]?.species ? 'supported' : 'unknown',
    form: encounter[0]?.form ? 'supported' : 'unknown',
    abilityMechanic,
    abilities,
    moves: moves.map(move => move.name),
    heldItem,
  };
}

export async function readSpecialMoves() {
  if (process.env.POKEDEX_GAME_DATA_READS !== '1') return [];
  return prisma.$queryRaw`SELECT "sourceId", name, classification FROM "SpecialMoveReference" ORDER BY name`;
}

export function versionedMoveJoin() {
  return process.env.POKEDEX_GAME_DATA_READS === '1'
    ? Prisma.sql`LEFT JOIN "MoveVersionProperties" history ON history."moveId" = learn."moveId" AND history."versionGroup" = learn."versionGroup"`
    : Prisma.empty;
}
