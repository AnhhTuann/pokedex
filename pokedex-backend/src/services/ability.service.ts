import { normalizeCatalogSearch } from '../lib/display-name.js';
import { prisma } from '../db/prisma.js';

export const abilityService = {
  getAllAbilities: async ({ gen = null, limit = 20, offset = 0, search = '' }: any) => {
    const where: any = {};
    if (gen !== null && gen !== undefined) {
      where.generation = gen;
    }
    if (search) {
      const slug = normalizeCatalogSearch(search);
      where.OR = [search, slug].filter(Boolean).map(name => ({ name: { contains: name, mode: 'insensitive' } }));
    }

    const totalCount = await prisma.ability.count({ where });
    const results = await prisma.ability.findMany({
      where,
      orderBy: { name: 'asc' },
      take: Math.min(10_000, Math.max(0, limit ?? 20)),
      skip: Math.max(0, offset ?? 0),
      include: {
        pokemons: {
          include: {
            types: true
          }
        }
      }
    });

    const mappedResults = results.map((ability: any) => ({
      id: ability.id,
      name: ability.name,
      generation: ability.generation,
      flavorText: ability.flavorText,
      shortEffect: ability.shortEffect,
      effect: ability.effect,
      pokemons: ability.pokemons.map((p: any) => ({
        id: p.pokedexNumber,
        name: p.name,
        types: p.types.map((t: any) => t.name),
        image: p.imageUrl || `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${p.pokedexNumber}.png`,
        shinyImage: p.shinyImageUrl,
        category: p.category,
        speciesId: p.speciesId || p.pokedexNumber
      }))
    }));

    return {
      results: mappedResults,
      totalCount
    };
  }
};
