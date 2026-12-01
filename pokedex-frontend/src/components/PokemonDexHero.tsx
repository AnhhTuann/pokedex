import type { CSSProperties } from 'react';
import { useQuery } from '@apollo/client';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { usePokemonShowcase } from '../hooks/usePokemonShowcase';
import { getTypeBadgeColor } from '../lib/utils';
import { GET_POKEMON_CATALOG_COUNTS } from '../services/graphql/pokemonHero.queries';
import styles from '../styles/pages/PokemonDex.module.scss';

const countsFormatter = new Intl.NumberFormat('vi-VN');

function HeroArtwork({ showcase, onOpenPokemon }: {
  showcase: ReturnType<typeof usePokemonShowcase>;
  onOpenPokemon: (id: number) => void;
}) {
  const reduceMotion = useReducedMotion();
  const { pokemon, src, visible } = showcase;
  const transition = { duration: reduceMotion ? 0 : 0.7, ease: 'easeInOut' as const };
  const float = !reduceMotion && visible;
  const primary = pokemon?.types[0];
  const secondary = pokemon?.types[1] ?? primary;

  return (
    <>
      <div className={styles.heroVisual} aria-hidden="true">
        <AnimatePresence>
          {pokemon && (
            <motion.div
              key={pokemon.id}
              className={styles.heroFeature}
              style={{
                '--hero-primary-type': getTypeBadgeColor(primary),
                '--hero-secondary-type': getTypeBadgeColor(secondary),
              } as CSSProperties}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={transition}
            />
          )}
        </AnimatePresence>
        <motion.span
          className={styles.heroWatermark}
          initial={false}
          animate={{ rotate: float ? [-24, 336] : -24 }}
          transition={float ? { duration: 60, repeat: Infinity, ease: 'linear' } : { duration: 0 }}
        />
      </div>
      <button
        type="button"
        className={styles.heroArtworkSlot}
        aria-label="Xem chi tiết Pokémon nổi bật"
        disabled={!pokemon}
        onClick={() => pokemon && onOpenPokemon(pokemon.id)}
      >
        <AnimatePresence>
          {pokemon && src && (
            <motion.span
              key={pokemon.id}
              className={styles.heroArtworkFrame}
              initial={{ opacity: 0, scale: reduceMotion ? 1 : 0.85, y: reduceMotion ? 0 : 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: reduceMotion ? 1 : 0.85, y: reduceMotion ? 0 : -15 }}
              transition={transition}
            >
              <motion.img
                className={styles.heroArtwork}
                src={src}
                alt=""
                width={188}
                height={188}
                animate={{ y: float ? [0, -6, 0] : 0 }}
                transition={float ? { duration: 4, repeat: Infinity, ease: 'easeInOut' } : { duration: 0 }}
              />
            </motion.span>
          )}
        </AnimatePresence>
      </button>
    </>
  );
}

export default function PokemonDexHero({ game, onOpenPokemon }: {
  game?: string;
  onOpenPokemon: (id: number) => void;
}) {
  const showcase = usePokemonShowcase(game);
  const { data: counts, error: countsError } = useQuery<{
    pokemonCatalogCounts: { speciesCount: number; formCount: number };
  }>(GET_POKEMON_CATALOG_COUNTS);

  const catalog = counts?.pokemonCatalogCounts;
  return (
    <header className={styles.hero}>
      <div className={styles.heroIntro}>
        <h1>Khám phá Pokémon</h1>
        {catalog ? (
          <p className={styles.heroStats}>
            <span><strong>{countsFormatter.format(catalog.speciesCount)}</strong> loài</span>
            <span><strong>{countsFormatter.format(catalog.formCount)}</strong> dạng</span>
          </p>
        ) : (
          <p className={styles.heroStats} role="status">
            {countsError ? 'Chưa tải được số liệu' : 'Đang tải danh mục…'}
          </p>
        )}
      </div>
      <HeroArtwork showcase={showcase} onOpenPokemon={onOpenPokemon} />
      <div className={styles.heroProgress} aria-hidden="true">
        <span ref={showcase.progressRef} />
      </div>
    </header>
  );
}
