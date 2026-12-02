import { useEffect, useState } from 'react';
import type { Move, PokemonListItem, PokemonVariety } from '../../types';

export type VersionMoveProperties = {
  type: string | null; damageClass: string | null; power: number | null; pp: number | null;
  accuracy: number | null; priority: number | null; effectSourceId: number | null; effectChance: number | null;
  categoryRule: string; versionGroup: string;
  description: string | null; effect: string | null; effectScope: string | null;
};

export type DetailMove = Omit<Move, 'type' | 'damageClass'> & {
  type?: string | null;
  damageClass?: string | null;
  learnMethod?: string | null;
  levelLearnedAt?: number | null;
  sourceOrder?: number | null;
  versionProperties?: VersionMoveProperties | null;
  enhancementLevel?: number | null;
};
export type Evolution = PokemonListItem & { minLevel?: number | null; trigger?: string | null };
export type StoredEvolutionCondition = {
  sourceId: number; fromId: number; toId: number; fromName: string; toName: string; trigger: string; sourceVersionGroup: string;
  criteria: { key: string; value: string }[];
};
export interface DetailPokemon extends PokemonListItem {
  description?: string | null;
  height?: number | null;
  weight?: number | null;
  abilities?: string[] | null;
  canonicalId?: number | null;
  sourcePokemonId?: number | null;
  evolutionConditions?: StoredEvolutionCondition[] | null;
  abilityAssignments?: { name: string; slot: number; hidden: boolean; shortEffect: string | null; flavorText: string | null }[] | null;
  stats?: { name: string; value: number }[] | null;
  cry?: string | null;
  gameVersions?: string[] | null;
  evolutions?: Evolution[] | null;
  moves?: DetailMove[] | null;
  locations?: string[] | null;
  megaEvolutions?: PokemonVariety[] | null;
  alternativeForms?: PokemonVariety[] | null;
}

type Named = { name: string };
export interface PokemonMetadata {
  abilities: { ability: Named; is_hidden: boolean }[];
  moves: {
    move: Named;
    version_group_details: { level_learned_at: number; version_group: Named; move_learn_method: Named }[];
  }[];
}
export interface EvolutionNode {
  species: Named & { url: string };
  evolves_to: EvolutionNode[];
  evolution_details: Record<string, unknown>[];
}

export function usePokeResource<T>(path?: string) {
  const [result, setResult] = useState<{ path: string; data?: T }>();
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 6000);
    let active = true;
    void fetch(`https://pokeapi.co/api/v2/${path}`, { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error('Could not load PokéAPI data');
        return response.json() as Promise<T>;
      })
      .then(data => { if (active) setResult({ path, data }); })
      .catch(() => { if (active) setResult({ path }); })
      .finally(() => window.clearTimeout(timeout));
    return () => {
      active = false;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [path]);

  return {
    data: path && result?.path === path ? result.data : undefined,
    loading: Boolean(path && result?.path !== path),
  };
}

export function detailName(name: string) {
  const mega = name.match(/^(.+)-mega(?:-([xy]))?$/i);
  const gmax = name.match(/^(.+)-gmax$/i);
  const text = mega ? `Mega ${mega[1]}${mega[2] ? ` ${mega[2].toUpperCase()}` : ''}`
    : gmax ? `Gigantamax ${gmax[1]}` : name;
  return text.replaceAll('-', ' ').replace(/\b[a-z]/g, letter => letter.toUpperCase());
}
