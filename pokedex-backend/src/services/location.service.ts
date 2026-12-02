import { Prisma } from '@prisma/client';
import { prisma } from '../db/prisma.js';

type EncounterRow = {
  id: number;
  pokemonId: number;
  locationName: string;
  versionName: string;
  method: string | null;
  minLevel: number | null;
  maxLevel: number | null;
  chance: number | null;
};

function normalizeEncounter(row: EncounterRow) {
  return { ...row, chance: row.method == null && row.chance === 0 ? null : row.chance };
}

function encounterTable() {
  return process.env.POKEDEX_VERSIONED_ENCOUNTER_READS === '1'
    ? Prisma.sql`"EncounterCatalog"`
    : Prisma.sql`"Encounter"`;
}

export const locationService = {
  getEncounterVersions: async () => {
    const result = await prisma.$queryRaw<{ versionName: string }[]>`
      SELECT DISTINCT "versionName" FROM ${encounterTable()} ORDER BY "versionName"
    `;
    return result.map(row => row.versionName);
  },

  getLocations: async (version: string) => {
    const result = await prisma.$queryRaw<{ locationName: string }[]>`
      SELECT DISTINCT "locationName" FROM ${encounterTable()}
      WHERE "versionName" = ${version.toLowerCase()}
      ORDER BY "locationName"
    `;
    return result.map(row => row.locationName);
  },

  getPokemonEncounters: async (pokemonId: number, version?: string) => {
    const filter = version && version.toUpperCase() !== 'ALL'
      ? Prisma.sql`AND "versionName" = ${version.toLowerCase()}`
      : Prisma.empty;
    const rows = await prisma.$queryRaw<EncounterRow[]>`
      SELECT * FROM ${encounterTable()} WHERE "pokemonId" = ${pokemonId} ${filter}
      ORDER BY "locationName", "versionName", method, id
    `;
    return rows.map(normalizeEncounter);
  },

  getLocationEncounters: async (locationName: string, version: string) => {
    const encounters = await prisma.$queryRaw<EncounterRow[]>`
      SELECT * FROM ${encounterTable()}
      WHERE "locationName" = ${locationName.toLowerCase()} AND "versionName" = ${version.toLowerCase()}
      ORDER BY method, "pokemonId", id
    `;
    const numbers = [...new Set(encounters.map(row => row.pokemonId))];
    const pokemon = new Map((await prisma.pokemon.findMany({
      where: { pokedexNumber: { in: numbers } },
      include: { types: true },
    })).map(row => [row.pokedexNumber, {
      id: row.pokedexNumber,
      name: row.name,
      types: row.types.map(type => type.name),
      image: row.imageUrl || `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${row.pokedexNumber}.png`,
      shinyImage: row.shinyImageUrl,
      category: row.category,
      speciesId: row.speciesId || row.pokedexNumber,
    }]));
    return encounters.map(row => ({
      ...normalizeEncounter(row),
      pokemon: pokemon.get(row.pokemonId),
    }));
  },
};
