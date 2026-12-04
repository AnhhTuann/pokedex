import { catalogSearchMatches, pokemonDisplayName } from '../lib/displayName';
import { useQuery } from '@apollo/client';
import { Check, ChevronDown, CircleDot, Eye, MoreHorizontal, Sparkles } from 'lucide-react';
import { memo, useMemo, useRef, useState } from 'react';
import { GENERATION_VERSIONS, getRegionAndGame } from '../App';
import GameVersionSelector from '../components/GameVersionSelector';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import {
  CatalogState, EncyclopediaHero, EncyclopediaPage, FilterSelect, Label, LoadMore,
  Results, ResultTransition, SearchInput, TypeBadge, ViewToggle, encyclopediaStyles as ui,
} from '../features/encyclopedia/Encyclopedia';
import { catalogSearch } from '../features/encyclopedia/catalog';
import { PokemonDetailDialog } from '../features/pokemon-detail/PokemonDetailDialog';
import { detailName } from '../features/pokemon-detail/detailData';
import { CollectionMeter, TrainerArt, formatPercent, formLabel } from '../features/trainer-tools/TrainerTools';
import { collectionProgress } from '../features/trainer-tools/collection';
import { useCatchStore } from '../lib/catchStore';
import { useTeamStore } from '../lib/teamStore';
import { formatSpeciesId, getTypeBadgeColor } from '../lib/utils';
import { GET_POKEMON_LIST } from '../services/graphql/pokemon.queries';
import type { PokemonListItem } from '../types';
import { TYPE_LIST } from '../utils/typeMatchups';
import styles from '../styles/pages/CatchTracker.module.scss';
import type { CSSProperties } from 'react';

const chunk = 40;
const modes = [
  { value: 'all', label: 'All Pokémon' }, { value: 'caught', label: 'Caught' },
  { value: 'uncaught', label: 'Uncaught' }, { value: 'shiny', label: 'Shiny' },
] as const;
type Mode = typeof modes[number]['value'];
type Catalog = { pokemonList: { results: PokemonListItem[]; totalCount: number } };

const TrackerCard = memo(function TrackerCard({ pokemon, caught, shiny, showShiny, onDetails }: {
  pokemon: PokemonListItem; caught: boolean; shiny: boolean; showShiny: boolean; onDetails: (id: number) => void;
}) {
  const toggleCaught = useCatchStore(state => state.toggleCaught);
  const toggleShiny = useCatchStore(state => state.toggleShiny);
  const name = pokemonDisplayName(pokemon.name);
  const form = formLabel(pokemon.name, pokemon.id, pokemon.speciesId);
  return <article className={styles.card} aria-label={name} data-caught={caught} data-shiny={shiny}
    style={{ '--tracker-type': getTypeBadgeColor(pokemon.types[0]) } as CSSProperties}>
    <div className={styles.cardTop}>
      <small>{formatSpeciesId(pokemon.speciesId || pokemon.id)}</small>
      <div>
        <button type="button" aria-label={`Caught ${name}`} aria-pressed={caught} onClick={() => toggleCaught(pokemon.id)} title={caught ? 'Mark as uncaught' : 'Mark as caught'}><Check size={16} aria-hidden="true" /></button>
        <button type="button" aria-label={`Shiny ${name}`} aria-pressed={shiny} onClick={() => toggleShiny(pokemon.id)} title={shiny ? 'Unmark Shiny' : 'Mark Shiny'}><Sparkles size={16} aria-hidden="true" /></button>
      </div>
    </div>
    <button type="button" className={styles.artwork} onClick={() => onDetails(pokemon.id)} aria-label={`View ${name} details`} aria-haspopup="dialog">
      <TrainerArt image={pokemon.image} shinyImage={shiny || showShiny ? pokemon.shinyImage : undefined} />
      <Eye size={16} className={styles.eye} aria-hidden="true" />
    </button>
    <h3>{name}</h3>
    <div className={ui.badges}>{pokemon.types.map(type => <TypeBadge key={type} type={type} />)}{form && <Label>{form}</Label>}</div>
  </article>;
});

export default function CatchTracker() {
  const { caughtPokemonIds, shinyPokemonIds, markAllCaught, resetAll } = useCatchStore();
  const { selectedVersion, setSelectedVersion, isShinyMode } = useTeamStore();
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [mode, setMode] = useState<Mode>('all');
  const [limit, setLimit] = useState(chunk);
  const [details, setDetails] = useState<number | null>(null);
  const [selectVersion, setSelectVersion] = useState(false);
  const [bulk, setBulk] = useState<{ ids: number[] } | 'reset'>();
  const overflow = useRef<HTMLDetailsElement>(null);
  const { region, game } = getRegionAndGame(selectedVersion);
  const regionActive = game !== 'ALL';
  const versionLabel = GENERATION_VERSIONS.flatMap(group => group.rows.flatMap(row => row.games)).find(row => row.name === game)?.label ?? 'All versions';
  const national = useQuery<Catalog>(GET_POKEMON_LIST, { variables: { limit: 10_000 } });
  const regional = useQuery<Catalog>(GET_POKEMON_LIST, { variables: { limit: 10_000, region, game }, skip: !regionActive });
  const current = regionActive ? regional : national;
  const nationalRecords = national.data?.pokemonList?.results;
  const currentRecords = current.data?.pokemonList?.results ?? [];
  const caught = useMemo(() => new Set(caughtPokemonIds), [caughtPokemonIds]);
  const shiny = useMemo(() => new Set(shinyPokemonIds), [shinyPokemonIds]);
  const progress = useMemo(() => nationalRecords && collectionProgress(nationalRecords, caught, shiny), [nationalRecords, caught, shiny]);
  const gameProgress = useMemo(() => regionActive && regional.data && collectionProgress(currentRecords, caught, shiny, true),
    [regionActive, regional.data, currentRecords, caught, shiny]);
  const filtered = useMemo(() => {
    const term = catalogSearch(search);
    const dexNumber = search.trim().replace(/^#?0*/, '');
    return currentRecords.filter(pokemon => (!type || pokemon.types.includes(type))
      && (catalogSearchMatches(pokemon.name, pokemonDisplayName(pokemon.name), search) || (dexNumber && String(pokemon.speciesId || pokemon.id) === dexNumber))
      && (mode === 'all' || (mode === 'caught' && caught.has(pokemon.id))
        || (mode === 'uncaught' && !caught.has(pokemon.id)) || (mode === 'shiny' && shiny.has(pokemon.id))));
  }, [currentRecords, search, type, mode, caught, shiny]);
  const rows = filtered.slice(0, limit);
  const completion = progress?.total ? formatPercent(100 * progress.caught / progress.total) : '—';

  return <EncyclopediaPage accent="tracker">
    <EncyclopediaHero eyebrow="Trainer collection" title="Living Dex Tracker" description="Record caught and Shiny Pokémon by game. Your collection is saved on this device."
      count={progress?.total} unit="species" icon={CircleDot} />
    <section className={styles.summary} aria-label="Collection statistics">
      <div className={styles.metricGrid}>
        {[
          ['Total species', progress?.total], ['Caught species', progress?.caught], ['Uncaught species', progress && progress.total - progress.caught],
          ['Shiny species', progress?.shiny], ['Completion', completion],
        ].map(([label, value]) => <div key={label} className={styles.metric}><small>{label}</small><strong>{typeof value === 'number' ? value.toLocaleString() : value ?? '—'}</strong></div>)}
      </div>
      {national.error && <p role="alert" className={ui.muted}>Could not load National Dex totals.</p>}
      {progress && <div className={styles.progress}>
        <section><h2>National Dex</h2><CollectionMeter label="Caught species" value={progress.caught} total={progress.total} />
          <CollectionMeter label="Shiny species" value={progress.shiny} total={progress.total} shiny />
          <p className={ui.muted}>{progress.caughtEntries} / {progress.entries} entries caught · {progress.shinyEntries} Shiny entries. Forms are tracked separately. Any caught form counts once toward its species.</p>
        </section>
        {gameProgress && <section><h2>{versionLabel} Dex</h2>
          <CollectionMeter label="Caught Dex entries" value={gameProgress.caught} total={gameProgress.total} />
          <CollectionMeter label="Shiny Dex entries" value={gameProgress.shiny} total={gameProgress.total} shiny />
        </section>}
      </div>}
    </section>
    <div className={ui.toolbar} role="search" aria-label="Collection filters">
      <SearchInput label="Search Pokémon" value={search} onChange={value => { setSearch(value); setLimit(chunk); }} />
      <button type="button" className={ui.controlButton} aria-haspopup="dialog" aria-label={`Game version: ${versionLabel}`} onClick={() => setSelectVersion(true)}>
        {versionLabel}<ChevronDown size={16} aria-hidden="true" />
      </button>
      <FilterSelect label="Type" value={type} onChange={value => { setType(value); setLimit(chunk); }}>
        <option value="">All types</option>{TYPE_LIST.map(value => <option key={value} value={value}>{detailName(value)}</option>)}
      </FilterSelect>
      <div className={styles.mode}><ViewToggle label="Collection status" value={mode} onChange={value => { setMode(value); setLimit(chunk); }} options={modes} /></div>
      <details ref={overflow} className={styles.overflow} onKeyDown={event => { if (event.key === 'Escape' && overflow.current?.open) {
        overflow.current.open = false; overflow.current.querySelector('summary')?.focus();
      } }}>
        <summary className={ui.controlButton} aria-label="Collection actions"><MoreHorizontal size={18} aria-hidden="true" /></summary>
        <div>
          <button type="button" disabled={!filtered.length || current.loading || !!current.error} onClick={() => setBulk({ ids: filtered.map(row => row.id) })}>Mark filtered entries caught</button>
          <button type="button" disabled={!caught.size && !shiny.size} onClick={() => setBulk('reset')}>Reset collection progress</button>
        </div>
      </details>
    </div>
    {!current.loading && !current.error && <Results total={filtered.length} visible={rows.length} unit="matching entries" />}
    <CatalogState loading={current.loading} error={!!current.error} empty={!rows.length} noun="Pokémon">
      <ResultTransition identity={`${game}:${mode}:${type}`}><div className={styles.cards}>
        {rows.map(pokemon => <TrackerCard key={pokemon.id} pokemon={pokemon} caught={caught.has(pokemon.id)} shiny={shiny.has(pokemon.id)}
          showShiny={isShinyMode} onDetails={setDetails} />)}
      </div></ResultTransition>
      {rows.length < filtered.length && <LoadMore onClick={() => setLimit(value => value + chunk)} />}
    </CatalogState>
    {selectVersion && <GameVersionSelector version={selectedVersion} onSelect={value => { setSelectedVersion(value); setSelectVersion(false); setLimit(chunk); }} onClose={() => setSelectVersion(false)} />}
    {bulk && <ConfirmDialog title={bulk === 'reset' ? 'Reset collection progress?' : 'Mark filtered entries caught?'}
      confirmLabel={bulk === 'reset' ? 'Reset collection' : 'Mark caught'} danger={bulk === 'reset'} onClose={() => setBulk(undefined)}
      onConfirm={() => {
        if (bulk === 'reset') resetAll(); else markAllCaught(bulk.ids);
        setBulk(undefined);
        requestAnimationFrame(() => { if (overflow.current) { overflow.current.open = false; overflow.current.querySelector('summary')?.focus(); } });
      }}>
      {bulk === 'reset' ? 'Remove all caught and Shiny marks on this device, across every game version.'
        : `Mark all ${bulk.ids.length} entries matching the current game, search, type and collection filters. This includes entries beyond the visible page.`}
    </ConfirmDialog>}
    <PokemonDetailDialog id={details} onSelect={setDetails} onClose={() => setDetails(null)} />
  </EncyclopediaPage>;
}
