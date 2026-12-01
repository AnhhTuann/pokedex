import { useEffect, useRef, useState } from 'react';
import { useApolloClient } from '@apollo/client';
import { assetUrl } from '../lib/apiConfig';
import { useTeamStore } from '../lib/teamStore';
import { GET_FEATURED_POKEMON } from '../services/graphql/pokemonHero.queries';

type FeaturedPokemon = { id: number; types: string[]; image: string | null; shinyImage: string | null };
type ShowcasePick = { pokemon: FeaturedPokemon; src: string | null; shiny: boolean };

const rotationMs = 60_000;
const previousFeatureKey = 'pokedex:previous-hero';

function previousFeatureId() {
  try {
    const id = Number(sessionStorage.getItem(previousFeatureKey));
    return Number.isInteger(id) && id > 0 && id <= 2147483647 ? id : undefined;
  } catch {
    return undefined;
  }
}

async function loadArtwork(pokemon: FeaturedPokemon, shiny: boolean) {
  for (const url of new Set([shiny ? pokemon.shinyImage : null, pokemon.image])) {
    if (!url) continue;
    const src = assetUrl(url);
    const image = new Image();
    image.src = src;
    try {
      await image.decode();
      return src;
    } catch {
      // Fall back to normal artwork when the shiny file is unavailable.
    }
  }
  return null;
}

export function usePokemonShowcase(game?: string) {
  const client = useApolloClient();
  const shiny = useTeamStore((state) => state.isShinyMode);
  const [pick, setPick] = useState<ShowcasePick | null>(null);
  const [artwork, setArtwork] = useState<{ pick: ShowcasePick; src: string | null }>();
  const [visible, setVisible] = useState(() => !document.hidden);
  const progressRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!pick || pick.shiny === shiny) return;
    let active = true;
    void loadArtwork(pick.pokemon, shiny).then((src) => {
      if (active) setArtwork({ pick, src });
    });
    return () => { active = false; };
  }, [pick, shiny]);

  useEffect(() => {
    const controller = new AbortController();
    let currentId: number | undefined;
    let next: Promise<ShowcasePick | null> | undefined;
    let timer: number | undefined;
    let startedAt = 0;
    let remaining = rotationMs;
    let changing = false;
    let progress: Animation | undefined;

    async function preload(excludeId?: number) {
      try {
        const { data } = await client.query<{ randomPokemon: FeaturedPokemon | null }>({
          query: GET_FEATURED_POKEMON,
          variables: { game, excludeId },
          fetchPolicy: 'no-cache',
          context: { queryDeduplication: false, fetchOptions: { signal: controller.signal } },
        });
        const pokemon = data.randomPokemon;
        if (!pokemon || controller.signal.aborted) return null;
        const shiny = useTeamStore.getState().isShinyMode;
        return { pokemon, shiny, src: await loadArtwork(pokemon, shiny) };
      } catch {
        return null;
      }
    }

    function schedule() {
      if (document.hidden || changing || timer !== undefined) return;
      if (currentId !== undefined) {
        progress ??= progressRef.current?.animate(
          [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
          {
            duration: rotationMs,
            fill: 'both',
            easing: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'steps(60, end)' : 'linear',
          },
        );
        if (progress) {
          progress.currentTime = rotationMs - remaining;
          progress.play();
        }
      }
      startedAt = performance.now();
      timer = window.setTimeout(() => {
        timer = undefined;
        remaining = 0;
        void advance();
      }, remaining);
    }

    function pause() {
      if (timer === undefined) return;
      window.clearTimeout(timer);
      timer = undefined;
      remaining = Math.max(0, remaining - (performance.now() - startedAt));
      progress?.pause();
    }

    async function advance() {
      if (changing || document.hidden || controller.signal.aborted) return;
      changing = true;

      const excludeId = currentId ?? previousFeatureId();
      const prefetched = next;
      next ??= preload(excludeId);
      let candidate = await next;
      if (!candidate && prefetched && !document.hidden && !controller.signal.aborted) {
        next = preload(excludeId);
        candidate = await next;
      }
      if (candidate && candidate.pokemon.id !== currentId) {
        // Shiny may have changed after this candidate was prefetched.
        const shiny = useTeamStore.getState().isShinyMode;
        if (shiny !== candidate.shiny) {
          candidate = { ...candidate, shiny, src: await loadArtwork(candidate.pokemon, shiny) };
          next = Promise.resolve(candidate);
        }
      }
      if (controller.signal.aborted) return;

      if (!document.hidden) {
        next = undefined;
        if (candidate && candidate.pokemon.id !== currentId) {
          currentId = candidate.pokemon.id;
          setPick(candidate);
          try {
            sessionStorage.setItem(previousFeatureKey, String(currentId));
          } catch {
            // The current ID still prevents duplicates within this session.
          }
          next = preload(currentId);
        }
        remaining = rotationMs;
      }

      changing = false;
      schedule();
    }

    function handleVisibility() {
      setVisible(!document.hidden);
      if (document.hidden) pause();
      else if (currentId === undefined) void advance();
      else schedule();
    }

    setPick(null);
    setArtwork(undefined);
    document.addEventListener('visibilitychange', handleVisibility);
    // Let React's development-only setup and cleanup finish before starting a request.
    queueMicrotask(() => { void advance(); });

    return () => {
      controller.abort();
      progress?.cancel();
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [client, game]);

  return {
    pokemon: pick?.pokemon,
    src: pick && (shiny !== pick.shiny && artwork?.pick === pick ? artwork.src : pick.src),
    visible,
    progressRef,
  };
}
