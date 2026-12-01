import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Sparkles, Heart, Scale } from 'lucide-react';
import PokemonDexHero from '../components/PokemonDexHero';
import PokeCard from '../components/PokeCard';
import SearchBar from '../components/SearchBar';
import { PokemonDetailDialog } from '../features/pokemon-detail/PokemonDetailDialog';
import CompareModal from '../components/CompareModal';
import { useMyPokedex } from '../lib/MyPokedexContext';
import { useTeamStore } from '../lib/teamStore';
import { getRegionAndGame, getGameGeneration } from '../App';
import { usePokemonList } from '../hooks/usePokemon';
import { Button } from '../components/common/Button';
import type { PokemonListItem } from '../types';
import { cn } from '../lib/utils';
import styles from '../styles/pages/PokemonDex.module.scss';

type ViewMode = 'all' | 'favorites' | 'compare';

export default function PokemonDex() {
  const [params, setParams] = useSearchParams();
  const { selectedVersion } = useTeamStore();
  const { favorites } = useMyPokedex();

  const [search, setSearch]           = useState('');
  const [typeFilter, setTypeFilter]   = useState('');
  const [genFilter, setGenFilter]     = useState<number | null>(null);
  const [selectedId, setSelectedId]   = useState<number | null>(() => {
    const id = Number(params.get('pokemon'));
    return Number.isInteger(id) && id > 0 && id <= 2147483647 ? id : null;
  });
  const closeDetail = () => {
    setSelectedId(null);
    if (params.has('pokemon')) {
      const next = new URLSearchParams(params);
      next.delete('pokemon');
      setParams(next, { replace: true });
    }
  };
  const [viewMode, setViewMode]       = useState<ViewMode>('all');
  const [compareIds, setCompareIds]   = useState<number[]>([]);
  const [dexMode, setDexMode]         = useState<'regional' | 'national'>('regional');
  const [zaTab, setZaTab]             = useState<'lumiose' | 'hyperspace'>('lumiose');

  useEffect(() => {
    setDexMode('regional');
  }, [selectedVersion]);

  const isCompareMode = viewMode === 'compare';
  const showFavorites = viewMode === 'favorites';

  const handleCardClick = (id: number) => {
    if (isCompareMode) {
      setCompareIds(prev =>
        prev.includes(id) ? prev.filter(p => p !== id)
          : prev.length < 2 ? [...prev, id] : prev
      );
    } else {
      setSelectedId(id);
    }
  };

  const { region: rawRegion, game: rawGame } = getRegionAndGame(selectedVersion);
  const gameGen = getGameGeneration(selectedVersion);
  const isGen2OrHigher = gameGen >= 2;

  let queryRegion: string | undefined = undefined;
  let queryGame: string | undefined = undefined;
  let queryMaxGen: number | undefined = undefined;

  if (isGen2OrHigher && dexMode === 'national') {
    queryMaxGen = gameGen;
  } else {
    queryRegion = rawRegion !== 'ALL' ? rawRegion : undefined;
    queryGame = rawGame !== 'ALL' ? rawGame : undefined;
    if (selectedVersion === 'legends-za') {
      queryRegion = zaTab === 'lumiose' ? 'lumiose-city' : 'hyperspace';
    }
  }

  const { pokemonList, totalCount, loading, error, fetchMore } = usePokemonList({
    limit: 24, 
    offset: 0, 
    search, 
    type: typeFilter, 
    gen: genFilter, 
    ids: showFavorites ? favorites : null,
    region: queryRegion,
    game: queryGame,
    maxGen: queryMaxGen
  });

  const hasMore = pokemonList.length > 0 && pokemonList.length < totalCount;
  const isInitialLoad = loading && pokemonList.length === 0;

  const loadMore = () => {
    fetchMore({ variables: { offset: pokemonList.length } });
  };

  return (
    <div className={styles.container}>
      <PokemonDexHero game={rawGame === 'ALL' ? undefined : rawGame} onOpenPokemon={setSelectedId} />

      {/* Search & Filter Section */}
      <div className={styles.searchWrapper}>
        <SearchBar
          value={search}         onChange={setSearch}
          typeValue={typeFilter} onTypeChange={setTypeFilter}
          genValue={genFilter}   onGenChange={setGenFilter}
        />
      </div>

      {/* View Mode Toggle */}
      <div className={styles.modeToggleWrapper}>
        <div className={styles.modeToggle}>
          <button
            aria-pressed={viewMode === 'all'}
            onClick={() => { setViewMode('all'); setCompareIds([]); }}
            className={cn(
              styles.modeBtn,
              viewMode === 'all' && styles.activeBtnAll
            )}
          >
            <Sparkles size={16} />
            <span>All</span>
          </button>
          
          <button
            aria-pressed={viewMode === 'favorites'}
            onClick={() => { setViewMode('favorites'); setCompareIds([]); }}
            className={cn(
              styles.modeBtn,
              viewMode === 'favorites' && styles.activeBtnFav
            )}
          >
            <Heart size={16} />
            <span>Favs ({favorites.length})</span>
          </button>
          
          <button
            aria-pressed={viewMode === 'compare'}
            onClick={() => setViewMode('compare')}
            className={cn(
              styles.modeBtn,
              viewMode === 'compare' && styles.activeBtnComp
            )}
          >
            <Scale size={16} />
            <span>{compareIds.length === 2 ? 'Compare (2)' : 'Compare'}</span>
          </button>
        </div>
      </div>

      {/* Regional vs National Dex Switcher */}
      {isGen2OrHigher && selectedVersion !== 'ALL' && (
        <div className={styles.dexTabWrapper}>
          <div className={styles.dexToggle}>
            <button
              aria-pressed={dexMode === 'regional'}
              onClick={() => setDexMode('regional')}
              className={cn(
                styles.dexTab,
                dexMode === 'regional' && styles.activeDexTab
              )}
            >
              {(() => {
                if (!rawRegion) return 'Regional Dex';
                const parts = rawRegion.split('-');
                const capitalized = parts
                  .map(p => {
                    if (p === 'original' || p === 'extended' || p === 'updated' || p === 'letsgo') return '';
                    return p.charAt(0).toUpperCase() + p.slice(1);
                  })
                  .filter(Boolean)
                  .join(' ');
                return `${capitalized || 'Regional'} Dex`;
              })()}
            </button>
            <button
              aria-pressed={dexMode === 'national'}
              onClick={() => setDexMode('national')}
              className={cn(
                styles.dexTab,
                dexMode === 'national' && styles.activeDexTab
              )}
            >
              National Dex
            </button>
          </div>
        </div>
      )}

      {/* Legends: Z-A Regional Tabs */}
      {selectedVersion === 'legends-za' && dexMode === 'regional' && (
        <div className={styles.zaTabWrapper}>
          <div className={styles.zaToggle}>
            <button
              aria-pressed={zaTab === 'lumiose'}
              onClick={() => setZaTab('lumiose')}
              className={cn(
                styles.zaTab,
                zaTab === 'lumiose' && styles.activeZaTab
              )}
            >
              Lumiose City Dex
            </button>
            <button
              aria-pressed={zaTab === 'hyperspace'}
              onClick={() => setZaTab('hyperspace')}
              className={cn(
                styles.zaTab,
                zaTab === 'hyperspace' && styles.activeZaTab
              )}
            >
              Hyperspace Dex
            </button>
          </div>
        </div>
      )}

      {/* Count */}
      {!isInitialLoad && !error && (
        <p className={styles.infoText}>
          {totalCount} Pokémon {search ? `matching "${search}"` : ''}{genFilter ? ` · Gen ${genFilter}` : ''}
        </p>
      )}

      {/* Compare banner */}
      {isCompareMode && (
        <div className={styles.compareBanner}>
          {compareIds.length === 0 && 'Select 2 Pokémon to compare.'}
          {compareIds.length === 1 && 'Select 1 more Pokémon.'}
          {compareIds.length === 2 && 'Comparing 2 Pokémon.'}
        </div>
      )}

      {/* Pokemon Grid */}
      {isInitialLoad ? (
        <div className={styles.pokemonGrid} aria-label="Loading Pokémon" role="status">
          {[...Array(12)].map((_, i) => (
            <div key={i} className={styles.skeletonCard} />
          ))}
        </div>
      ) : error ? (
        <div className={styles.offlineBanner} role="alert">
          Pokémon could not be loaded.
        </div>
      ) : (
        <div className={styles.pokemonGrid}>
          {pokemonList.map((p: PokemonListItem) => (
            <PokeCard
              key={p.id}
              pokemon={p}
              variant="dex"
              onClick={() => handleCardClick(p.id)}
              isCompareMode={isCompareMode}
              isSelectedForCompare={compareIds.includes(p.id)}
            />
          ))}
        </div>
      )}

      {!isInitialLoad && !error && pokemonList.length === 0 && (
        <div className={styles.emptyText}>
          No Pokémon found.
        </div>
      )}

      {hasMore && (
        <div className={styles.loadMoreContainer}>
          <Button variant="outline" size="lg" onClick={loadMore} isLoading={loading} className="rounded-full px-8">
            {loading ? 'Loading...' : 'Load More'}
          </Button>
        </div>
      )}

      {/* Modals */}
      <PokemonDetailDialog id={selectedId} onClose={closeDetail} onSelect={setSelectedId} />
      <CompareModal ids={compareIds} onClose={() => { setCompareIds([]); setViewMode('all'); }} />
    </div>
  );
}
