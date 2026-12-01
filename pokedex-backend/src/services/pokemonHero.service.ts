import { access } from 'node:fs/promises';
import { resolve } from 'node:path';
import { randomInt } from 'node:crypto';
import type { Prisma } from '@prisma/client';
import { prisma } from '../db/prisma.js';

function artworkSlug(name: string) {
  const slug = name.toLowerCase().replace(/[^a-z0-9 -]/g, '').trim().replace(/ +/g, '-');
  const mega = slug.match(/^mega-(.+?)(-[xy])?$/);
  if (mega) return `${mega[1]}-mega${mega[2] ?? ''}`;
  const regional = slug.match(/^(alolan|galarian|hisuian|paldean|gigantamax)-(.+)$/);
  if (regional) {
    const suffixes = { alolan: 'alola', galarian: 'galar', hisuian: 'hisui', paldean: 'paldea', gigantamax: 'gmax' };
    return `${regional[2]}-${suffixes[regional[1] as keyof typeof suffixes]}`;
  }
  return slug;
}

async function webpArtwork(kind: 'normal' | 'shiny', slug: string, storedUrl: string | null) {
  if (storedUrl && /\.webp(?:[?#]|$)/i.test(storedUrl)) return storedUrl;
  if (!slug) return null;
  const localUrl = `/images/pokemon/${kind}/${slug}.webp`;
  try {
    await access(resolve(process.cwd(), `public${localUrl}`));
    return localUrl;
  } catch {
    return null;
  }
}

export async function getPokemonCatalogCounts() {
  const [counts] = await prisma.$queryRaw<{ speciesCount: number; formCount: number }[]>`
    SELECT COUNT(DISTINCT COALESCE(NULLIF("speciesId", 0), "pokedexNumber"))::int AS "speciesCount",
           COUNT(*)::int AS "formCount"
    FROM "Pokemon"
  `;
  return counts;
}

export async function getRandomPokemon({ game, excludeId }: { game?: string | null; excludeId?: number | null }) {
  const version = game?.trim().toLowerCase();
  let availability: Prisma.PokemonWhereInput = {};
  if (version && version !== 'all') {
    const base = { isDefault: true, gameVersions: { has: version } };
    // Legacy imports copied some later forms' species availability into the Gen I games.
    if (['red', 'blue', 'yellow'].includes(version)) {
      availability = { ...base, generation: 1 };
    } else {
      availability = { OR: [base, { isDefault: false, altFormAvailableIn: { has: version } }] };
    }
  }
  const pokemon = await prisma.$transaction(async (tx) => {
    const where = excludeId == null ? availability : { ...availability, pokedexNumber: { not: excludeId } };
    const count = await tx.pokemon.count({ where });

    return tx.pokemon.findFirst({
      where: count ? where : availability,
      orderBy: { pokedexNumber: 'asc' },
      skip: count ? randomInt(count) : 0,
      select: {
        pokedexNumber: true,
        name: true,
        types: { select: { name: true } },
        imageUrl: true,
        shinyImageUrl: true,
      },
    });
  }, { isolationLevel: 'RepeatableRead' });

  if (!pokemon) return null;
  const slug = artworkSlug(pokemon.name);
  const [image, shinyImage] = await Promise.all([
    webpArtwork('normal', slug, pokemon.imageUrl),
    webpArtwork('shiny', slug, pokemon.shinyImageUrl),
  ]);
  return {
    id: pokemon.pokedexNumber,
    types: pokemon.types.map(({ name }) => name),
    image,
    shinyImage,
  };
}
