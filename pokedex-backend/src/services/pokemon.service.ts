import { readEvolutionConditions } from './evolution-condition.service.js';
import { readPokemonAbilityAssignments, readPokemonAliases, readPokemonSourceId } from './pokemon-identity.service.js';
import { invalidInput } from '../lib/input.js';
import { prisma } from '../db/prisma.js';
import { normalizeCatalogSearch } from '../lib/display-name.js';

const evolutionChainCache = new Map<number, any>();

async function getFullEvolutionChain(pokemonId: number, signal = AbortSignal.timeout(5000)) {
  if (evolutionChainCache.has(pokemonId)) {
    return evolutionChainCache.get(pokemonId);
  }

  try {
    const speciesRes = await fetch(`https://pokeapi.co/api/v2/pokemon-species/${pokemonId}`, { signal });
    if (!speciesRes.ok) return null;
    const speciesData = await speciesRes.json();
    const chainUrl = speciesData.evolution_chain?.url;
    if (!chainUrl) return null;

    const chainRes = await fetch(chainUrl, { signal });
    if (!chainRes.ok) return null;
    const chainData = await chainRes.json();

    const chainList: { name: string; minLevel: number | null; trigger: string | null }[] = [];

    const traverse = (node: any) => {
      const details = node.evolution_details?.[0];
      chainList.push({
        name: node.species.name,
        minLevel: details?.min_level || null,
        trigger: details?.trigger?.name || null
      });
      for (const next of node.evolves_to) {
        traverse(next);
      }
    };

    traverse(chainData.chain);

    const result = [];
    for (const item of chainList) {
      if (signal.aborted) break;
      const dbP = await prisma.pokemon.findFirst({
        where: { name: { equals: item.name, mode: 'insensitive' } },
        include: { types: true }
      });

      if (dbP) {
        result.push({
          id: dbP.pokedexNumber,
          name: dbP.name,
          types: dbP.types.map((t: any) => t.name),
          image: dbP.imageUrl || `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${dbP.pokedexNumber}.png`,
          shinyImage: dbP.shinyImageUrl || `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/shiny/${dbP.pokedexNumber}.png`,
          minLevel: item.minLevel,
          trigger: item.trigger
        });
      } else {
        try {
          const pokeRes = await fetch(`https://pokeapi.co/api/v2/pokemon/${item.name.toLowerCase()}`, { signal });
          if (pokeRes.ok) {
            const pokeData = await pokeRes.json();
            result.push({
              id: pokeData.id,
              name: item.name,
              types: pokeData.types.map((t: any) => t.type.name),
              image: pokeData.sprites?.other?.['official-artwork']?.front_default || `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${pokeData.id}.png`,
              shinyImage: pokeData.sprites?.other?.['official-artwork']?.front_shiny || `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/shiny/${pokeData.id}.png`,
              minLevel: item.minLevel,
              trigger: item.trigger
            });
          }
        } catch (err) {
          console.error(`Error fetching fallback details for ${item.name}:`, err);
        }
      }
    }
    
    if (!signal.aborted) evolutionChainCache.set(pokemonId, result);
    return result;
  } catch (err) {
    console.error("Error getting full evolution chain:", err);
    return null;
  }
}

const alternativeFormsCache = new Map<number, any[]>();

async function getAlternativeForms(pokemonId: number, signal = AbortSignal.timeout(5000)): Promise<any[]> {
  if (alternativeFormsCache.has(pokemonId)) {
    return alternativeFormsCache.get(pokemonId) || [];
  }

  try {
    const speciesRes = await fetch(`https://pokeapi.co/api/v2/pokemon-species/${pokemonId}`, { signal });
    if (!speciesRes.ok) return [];
    const speciesData = await speciesRes.json();
    const varieties = speciesData.varieties || [];
    const nonDefault = varieties.filter((v: any) => !v.is_default);

    const forms = [];
    for (const v of nonDefault) {
      if (signal.aborted) break;
      try {
        const detailRes = await fetch(v.pokemon.url, { signal });
        if (!detailRes.ok) continue;
        const d = await detailRes.json();

        let parts = d.name.split('-');
        let base = parts[0];
        let form = parts.slice(1).join(' ');
        base = base.charAt(0).toUpperCase() + base.slice(1);

        let formattedName = d.name;
        if (form === 'alola') formattedName = `Alolan ${base}`;
        else if (form === 'galar') formattedName = `Galarian ${base}`;
        else if (form === 'hisui') formattedName = `Hisuian ${base}`;
        else if (form === 'paldea') formattedName = `Paldean ${base}`;
        else if (form === 'gmax') formattedName = `Gigantamax ${base}`;
        else if (form === 'mega') formattedName = `Mega ${base}`;
        else if (form === 'mega-x') formattedName = `Mega ${base} X`;
        else if (form === 'mega-y') formattedName = `Mega ${base} Y`;
        else {
          formattedName = parts.map((p: string) => p.charAt(0).toUpperCase() + p.slice(1)).join(' ');
        }

        let category: string | null = null;
        const genusObj = speciesData.genera?.find((g: any) => g.language?.name === "en");
        if (genusObj) {
          category = genusObj.genus;
        }

        forms.push({
          id: d.id,
          name: formattedName,
          types: d.types.map((t: any) => t.type.name),
          image: d.sprites?.other?.['official-artwork']?.front_default || d.sprites?.front_default || `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${d.id}.png`,
          shinyImage: d.sprites?.other?.['official-artwork']?.front_shiny || d.sprites?.front_shiny || `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/shiny/${d.id}.png`,
          category: category,
          speciesId: pokemonId
        });
      } catch (err) {
        console.error(`Error fetching alternative form detail for ${v.pokemon.name}:`, err);
      }
    }

    if (!signal.aborted) alternativeFormsCache.set(pokemonId, forms);
    return forms;
  } catch (err) {
    console.error(`Error fetching alternative forms for species ${pokemonId}:`, err);
    return [];
  }
}

export const pokemonService = {
  getFullEvolutionChain,
  getAlternativeForms,
  
  pokemonList: async ({ limit = 20, offset = 0, search = '', type = '', gen = null, ids = null, region = null, game = null, maxGen = null }: any) => {
    if (ids?.length > 10_000) throw invalidInput('Too many Pokémon identifiers');
    if (ids && Array.isArray(ids) && ids.length === 0) {
      return { results: [], totalCount: 0 };
    }

    const where: any = {};
    const aliases = await readPokemonAliases();
    const aliasByLocalId = new Map(aliases.map(row => [row.legacyLocalId, row]));
    if (aliases.length && !ids?.length) where.id = { notIn: aliases.map(row => row.legacyLocalId) };

    if (region && region !== 'ALL' && game && game !== 'ALL') {
      where.AND = [
        { regionalDexes: { has: region.toLowerCase() } },
        {
          OR: [
            { isDefault: true },
            { altFormAvailableIn: { has: game.toLowerCase() } }
          ]
        }
      ];
    }

    if (gen !== null) {
      where.generation = gen;
    } else if (maxGen !== null) {
      where.generation = { lte: maxGen };
    }
    if (ids && Array.isArray(ids) && ids.length > 0) {
      where.pokedexNumber = { in: ids };
    }
    if (search) {
      const number = Number(search);
      const numericSearch = Number.isInteger(number) && number >= 0 && number <= 2147483647;
      const canonical = !ids?.length ? aliases.find(row => row.legacyNumber === number)?.canonicalNumber : undefined;
      const searchWords = search.toLowerCase().trim();
      const searchSlug = normalizeCatalogSearch(searchWords);
      const formSearchAliases = searchSlug
        .replace(/^alolan-(.+)$/i, '$1-alola')
        .replace(/^galarian-(.+)$/i, '$1-galar')
        .replace(/^hisuian-(.+)$/i, '$1-hisui')
        .replace(/^paldean-(.+)$/i, '$1-paldea')
        .replace(/^gigantamax-(.+)$/i, '$1-gmax')
        .replace(/^mega-(.+)-(x|y|z)$/i, '$1-mega-$2')
        .replace(/^mega-(.+)$/i, '$1-mega');
      const searchOR = [
        { name: { contains: search.toLowerCase() } },
        ...(searchSlug !== searchWords ? [{ name: { contains: searchSlug } }] : []),
        ...(formSearchAliases !== searchSlug ? [{ name: { contains: formSearchAliases } }] : []),
        ...(numericSearch ? [{ pokedexNumber: canonical ?? number }, { speciesId: number }] : []),
      ];
      if (where.AND) {
        where.AND.push({ OR: searchOR });
      } else {
        where.OR = searchOR;
      }
    }
    if (type) {
      where.types = { some: { name: type.toLowerCase() } };
    }

    const pokemons = await prisma.pokemon.findMany({
      where,
      select: {
        id: true, pokedexNumber: true, speciesId: true, isDefault: true, name: true,
        imageUrl: true, shinyImageUrl: true, category: true, types: { select: { name: true } },
      },
    });

    let results: any[] = [];

    if (region && region !== 'ALL') {
      const regionName = region.toLowerCase();

      const dexEntries = await prisma.dexEntry.findMany({
        where: { regionName }
      });
      const entryMap = new Map<number, number>();
      for (const entry of dexEntries) {
        entryMap.set(entry.pokemonId, entry.entryNumber);
      }

      const baseIds = new Map(pokemons.map((pokemon) => [pokemon.pokedexNumber, pokemon.id]));
      const missingBaseNumbers = [...new Set(pokemons.flatMap((pokemon) =>
        !pokemon.isDefault && pokemon.speciesId && !baseIds.has(pokemon.speciesId) ? [pokemon.speciesId] : []))];
      if (missingBaseNumbers.length) {
        const bases = await prisma.pokemon.findMany({
          where: { pokedexNumber: { in: missingBaseNumbers } },
          select: { pokedexNumber: true, id: true },
        });
        for (const base of bases) baseIds.set(base.pokedexNumber, base.id);
      }

      for (const p of pokemons) {
        const alias = aliasByLocalId.get(p.id);
        const baseDbId = !p.isDefault && p.speciesId ? (baseIds.get(p.speciesId) ?? p.id) : p.id;
        const regNum = entryMap.get(baseDbId) || null;

        results.push({
          id: p.pokedexNumber,
          name: p.name,
          types: p.types.map((t: any) => t.name),
          image: alias?.canonicalImage || p.imageUrl || `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${p.pokedexNumber}.png`,
          shinyImage: alias ? alias.canonicalShinyImage : p.shinyImageUrl,
          category: p.category,
          regionalNumber: regNum,
          speciesId: p.speciesId || p.pokedexNumber
        });
      }

      results = results.filter(r => r.regionalNumber !== null);

      results.sort((a, b) => {
        if (a.regionalNumber !== b.regionalNumber) {
          return (a.regionalNumber || 0) - (b.regionalNumber || 0);
        }
        return a.id - b.id;
      });

    } else {
      for (const p of pokemons) {
        const alias = aliasByLocalId.get(p.id);
        results.push({
          id: p.pokedexNumber,
          name: p.name,
          types: p.types.map((t: any) => t.name),
          image: alias?.canonicalImage || p.imageUrl || `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${p.pokedexNumber}.png`,
          shinyImage: alias ? alias.canonicalShinyImage : p.shinyImageUrl,
          category: p.category,
          regionalNumber: null,
          speciesId: p.speciesId || p.pokedexNumber
        });
      }

      results.sort((a, b) => {
        const aBase = a.speciesId || a.id;
        const bBase = b.speciesId || b.id;
        if (aBase !== bBase) {
          return aBase - bBase;
        }
        return a.id - b.id;
      });
    }

    const uniqueKeys = new Set(
      results.map(r => r.regionalNumber !== null && r.regionalNumber !== undefined ? `R-${r.regionalNumber}` : `N-${r.speciesId}`)
    );
    const totalCount = uniqueKeys.size;
    const start = Math.max(0, offset ?? 0);
    const size = Math.min(10_000, Math.max(0, limit ?? 20));
    const paginatedResults = results.slice(start, start + size);

    return {
      results: paginatedResults,
      totalCount
    };
  },

  pokemonDetail: async (id: number) => {
    if (!Number.isInteger(id) || id <= 0) throw invalidInput('Invalid Pokémon identifier');
    const signal = AbortSignal.timeout(5000);
    const aliases = await readPokemonAliases();
    const canonical = aliases.find(row => row.legacyNumber === id);
    const p = await prisma.pokemon.findUnique({
      where: { pokedexNumber: canonical?.canonicalNumber ?? id },
      include: { 
        types: true, 
        abilities: true,
        varieties: true,
        evolvesTo: {
          include: { toPokemon: { include: { types: true } } }
        },
        evolvesFrom: {
          include: { fromPokemon: { include: { types: true } } }
        },
        moves: {
          include: { move: true }
        }
      }
    });

    if (!p) {
      try {
        const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}`, { signal });
        if (!res.ok) return null;
        const d = await res.json();

        let speciesId = id;
        if (d.species && d.species.url) {
          const speciesUrlParts = d.species.url.split('/').filter(Boolean);
          speciesId = parseInt(speciesUrlParts[speciesUrlParts.length - 1], 10);
        }

        let category: string | null = null;
        let description: string | null = null;
        let megaEvolutions: any[] = [];
        let alternativeForms: any[] = [];

        try {
          const speciesRes = await fetch(`https://pokeapi.co/api/v2/pokemon-species/${speciesId}`, { signal });
          if (speciesRes.ok) {
            const speciesData = await speciesRes.json();
            const genusObj = speciesData.genera?.find((g: any) => g.language?.name === "en");
            if (genusObj) {
              category = genusObj.genus;
            }

            const englishEntries = speciesData.flavor_text_entries?.filter((entry: any) => entry.language?.name === "en") || [];
            if (englishEntries.length > 0) {
              const rawText = englishEntries[englishEntries.length - 1].flavor_text;
              description = rawText
                .replace(/[\n\f\r\t]/g, " ")
                .replace(/\s+/g, " ")
                .trim();
            }

            const varieties = speciesData.varieties || [];
            const nonDefault = varieties.filter((v: any) => !v.is_default);

            for (const v of nonDefault) {

              if (signal.aborted) break;
              try {
                const detailRes = await fetch(v.pokemon.url, { signal });
                if (!detailRes.ok) continue;
                const dVar = await detailRes.json();

                const isMega = v.pokemon.name.includes("-mega");
                const isAlternative = !isMega;

                let parts = dVar.name.split('-');
                let base = parts[0];
                let form = parts.slice(1).join(' ');
                base = base.charAt(0).toUpperCase() + base.slice(1);

                let formattedName = dVar.name;
                if (form === 'alola') formattedName = `Alolan ${base}`;
                else if (form === 'galar') formattedName = `Galarian ${base}`;
                else if (form === 'hisui') formattedName = `Hisuian ${base}`;
                else if (form === 'paldea') formattedName = `Paldean ${base}`;
                else if (form === 'gmax') formattedName = `Gigantamax ${base}`;
                else if (form === 'mega') formattedName = `Mega ${base}`;
                else if (form === 'mega-x') formattedName = `Mega ${base} X`;
                else if (form === 'mega-y') formattedName = `Mega ${base} Y`;
                else {
                  formattedName = parts.map((p: string) => p.charAt(0).toUpperCase() + p.slice(1)).join(' ');
                }

                const item = {
                  id: dVar.id,
                  name: formattedName,
                  types: dVar.types.map((t: any) => t.type.name),
                  image: dVar.sprites?.other?.['official-artwork']?.front_default || dVar.sprites?.front_default || `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${dVar.id}.png`,
                  shinyImage: dVar.sprites?.other?.['official-artwork']?.front_shiny || dVar.sprites?.front_shiny || null,
                  isMega,
                  isAlternative
                };

                if (isMega) {
                  megaEvolutions.push(item);
                } else {
                  alternativeForms.push(item);
                }
              } catch (errVar) {
                console.error("Error fetching variety detail inside fallback:", errVar);
              }
            }
          }
        } catch (e) {
          console.error("Error fetching fallback species:", e);
        }

        const evolutions = (await getFullEvolutionChain(id, signal)) || [];

        const matchups = [
          { type: "fire", multiplier: 2.0 },
          { type: "water", multiplier: 0.5 },
          { type: "grass", multiplier: 0.5 }
        ];

        let parts = d.name.split('-');
        let baseName = parts[0];
        let formName = parts.slice(1).join(' ');
        baseName = baseName.charAt(0).toUpperCase() + baseName.slice(1);

        let formattedName = d.name;
        if (formName === 'alola') formattedName = `Alolan ${baseName}`;
        else if (formName === 'galar') formattedName = `Galarian ${baseName}`;
        else if (formName === 'hisui') formattedName = `Hisuian ${baseName}`;
        else if (formName === 'paldea') formattedName = `Paldean ${baseName}`;
        else if (formName === 'gmax') formattedName = `Gigantamax ${baseName}`;
        else if (formName === 'mega') formattedName = `Mega ${baseName}`;
        else if (formName === 'mega-x') formattedName = `Mega ${baseName} X`;
        else if (formName === 'mega-y') formattedName = `Mega ${baseName} Y`;
        else {
          formattedName = parts.map((p: string) => p.charAt(0).toUpperCase() + p.slice(1)).join(' ');
        }

        return {
          id: d.id,
          name: formattedName,
          types: d.types.map((t: any) => t.type.name),
          image: d.sprites?.other?.['official-artwork']?.front_default || d.sprites?.front_default || `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`,
          shinyImage: d.sprites?.other?.['official-artwork']?.front_shiny || d.sprites?.front_shiny || null,
          category,
          height: d.height,
          weight: d.weight,
          stats: d.stats.map((s: any) => ({
            name: s.stat.name,
            value: s.base_stat
          })),
          abilities: d.abilities.map((a: any) => a.ability.name),
          description: description || `An alternative form of ${baseName}.`,
          flavorTexts: [],
          gameVersions: d.game_indices ? d.game_indices.slice(0, 12).map((gi: any) => gi.version.name) : [],
          evolutions,
          matchups,
          cry: d.cries?.latest || null,
          moves: [],
          megaEvolutions,
          alternativeForms,
          speciesId
        };
      } catch (err) {
        console.error("Error fetching form from PokeAPI fallback:", err);
        return null;
      }
    }

    const upstream = await readPokemonSourceId(p.id);
    const sourcePokemonId = upstream ?? p.pokedexNumber;
    const species = p.speciesId ?? sourcePokemonId;
    const [chain, evolutionConditions] = await Promise.all([
      getFullEvolutionChain(species, signal), readEvolutionConditions(species),
    ]);
    const evolutions = chain ?? [];

    const matchups = [
      { type: "fire", multiplier: 2.0 },
      { type: "water", multiplier: 0.5 },
      { type: "grass", multiplier: 0.5 }
    ];

    const abilityAssignments = await readPokemonAbilityAssignments(p.id);
    const legacyNumbers = new Set(aliases.map(row => row.legacyNumber));
    const megaEvolutions = p.varieties.filter(v => v.isMega && !legacyNumbers.has(v.id)).map(v => ({
      id: v.id,
      name: v.name,
      types: v.types,
      image: v.imageUrl,
      shinyImage: v.shinyImageUrl,
      isMega: v.isMega,
      isAlternative: v.isAlternative,
      speciesId: p.pokedexNumber
    }));

    const alternativeForms = (p.varieties || []).filter((v: any) => v.isAlternative).map((v: any) => ({
      id: v.id,
      name: v.name,
      types: v.types,
      image: v.imageUrl,
      shinyImage: v.shinyImageUrl,
      isMega: v.isMega,
      isAlternative: v.isAlternative,
      speciesId: p.pokedexNumber
    }));

    return {
      id,
      canonicalId: canonical?.canonicalNumber,
      sourcePokemonId: upstream,
      evolutionConditions,
      name: p.name,
      types: p.types.map((t: any) => t.name),
      image: p.imageUrl || `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${p.pokedexNumber}.png`,
      shinyImage: p.shinyImageUrl,
      category: p.category,
      height: p.height,
      weight: p.weight,
      stats: [
        { name: 'hp', value: p.hp },
        { name: 'attack', value: p.attack },
        { name: 'defense', value: p.defense },
        { name: 'special-attack', value: p.specialAttack },
        { name: 'special-defense', value: p.specialDefense },
        { name: 'speed', value: p.speed },
      ],
      abilities: p.abilities.map((a: any) => a.name),
      abilityAssignments,
      description: p.description || "A mysterious Pokémon from the Kanto region.",
      flavorTexts: [],
      gameVersions: p.gameVersions,
      evolutions,
      matchups,
      cry: `https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/${sourcePokemonId}.ogg`,
      moves: p.moves.map((pm: any) => ({
        name: pm.move.name,
        type: pm.move.type,
        power: pm.move.power,
        accuracy: pm.move.accuracy,
        pp: pm.move.pp,
        generation: pm.move.generation,
        description: pm.move.description,
        effect: pm.move.effect,
        damageClass: pm.move.damageClass,
        learnMethod: pm.learnMethod,
        levelLearnedAt: pm.levelLearnedAt
      })),
      megaEvolutions,
      alternativeForms,
      speciesId: p.speciesId || p.pokedexNumber
    };
  }
};
