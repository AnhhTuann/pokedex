import { gql, useQuery } from '@apollo/client';
import { useSearchParams } from 'react-router-dom';
import { Building2, ChevronDown, Compass, Fish, Footprints, House, MapPin, Mountain, Route, Trees, Waves } from 'lucide-react';
import { useMemo, useState } from 'react';
import { GENERATION_VERSIONS, getRegionAndGame, VERSION_COLORS } from '../App';
import GameVersionSelector from '../components/GameVersionSelector';
import {
  CatalogState, DetailDrawer, DetailSection, EncyclopediaHero, EncyclopediaPage, ResultTransition, EntryIcon, Label,
  Results, RowArrow, SearchInput, Sprite, TypeBadge, encyclopediaStyles as ui,
} from '../features/encyclopedia/Encyclopedia';
import { catalogSearch } from '../features/encyclopedia/catalog';
import { capitalizeSlug } from '../lib/utils';
import type { PokemonListItem } from '../types';
import styles from '../styles/pages/LocationDex.module.scss';

const GET_LOCATIONS = gql`
  query GetLocations($version: String!) { getLocations(version: $version) }
`;
const GET_ENCOUNTERS = gql`
  query GetLocationEncounters($locationName: String!, $version: String!) {
    getLocationEncounters(locationName: $locationName, version: $version) {
      id versionName method minLevel maxLevel chance
      pokemon { id name types image category }
    }
  }
`;

interface Encounter {
  id: number; versionName: string; method?: string | null; minLevel?: number | null; maxLevel?: number | null;
  chance?: number | null; pokemon?: PokemonListItem | null;
}

const areaKinds = [
  { words: ['city'], label: 'Cities', icon: Building2 },
  { words: ['town', 'village'], label: 'Towns and villages', icon: House },
  { words: ['route'], label: 'Routes', icon: Route },
  { words: ['forest', 'woods'], label: 'Forests', icon: Trees },
  { words: ['cave', 'cavern', 'tunnel'], label: 'Caves and tunnels', icon: Mountain },
  { words: ['mount', 'mountain', 'mt'], label: 'Mountains', icon: Mountain },
  { words: ['lake', 'lakefront'], label: 'Lakes', icon: Waves },
  { words: ['sea', 'ocean'], label: 'Seas', icon: Waves },
  { words: ['safari', 'park', 'ruins'], label: 'Parks, ruins and reserves', icon: Compass },
];
const other = { label: 'Other areas', icon: MapPin };

function versionLabel(version: string) {
  return GENERATION_VERSIONS.flatMap(group => group.rows.flatMap(row => row.games)).find(game => game.name === version)?.label ?? capitalizeSlug(version);
}

function Encounters({ location, version }: { location: string; version: string }) {
  const { data, loading, error } = useQuery<{ getLocationEncounters: Encounter[] }>(GET_ENCOUNTERS, {
    variables: { locationName: location, version },
  });
  const rows = data?.getLocationEncounters ?? [];
  const groups = new Map<string, Encounter[]>();
  for (const encounter of rows) {
    const method = encounter.method || 'Method unrecorded';
    groups.set(method, [...(groups.get(method) ?? []), encounter]);
  }
  return <CatalogState loading={loading} error={!!error} empty={!rows.length} noun="encounters">
    {[...groups].map(([method, encounters]) => {
      const Icon = method.includes('rod') || method.includes('fish') ? Fish : method.includes('surf') ? Waves : method === 'walk' ? Footprints : MapPin;
      return <DetailSection key={method} title={capitalizeSlug(method)}>
        <ul className={ui.detailList}>{encounters.map(encounter => {
          const { pokemon, minLevel, maxLevel, chance } = encounter;
          const levels = minLevel == null && maxLevel == null ? null
            : minLevel == null ? `Max Lv. ${maxLevel}` : maxLevel == null ? `Min Lv. ${minLevel}`
              : `Lv. ${minLevel}${minLevel !== maxLevel ? `–${maxLevel}` : ''}`;
          return <li key={encounter.id} className={ui.detailRow}>
            <Sprite src={pokemon?.image} fallback={Icon} />
            <div><strong>{pokemon ? capitalizeSlug(pokemon.name) : 'Pokémon unrecorded'}</strong>
              <span className={ui.badges}>
                {pokemon?.types.map(type => <TypeBadge key={type} type={type} />)}
                {levels && <Label>{levels}</Label>}
              </span>
            </div>
            <span className={styles.rate}>{chance != null ? `${chance}%` : 'Rate unrecorded'}</span>
          </li>;
        })}</ul>
      </DetailSection>;
    })}
  </CatalogState>;
}

export default function LocationDex() {
  const [params] = useSearchParams();
  const [version, setVersion] = useState(() => {
    const requested = params.get('version');
    return requested && GENERATION_VERSIONS.some(group => group.rows.some(row => row.games.some(game => game.name === requested)))
      ? requested : 'platinum';
  });
  const [selector, setSelector] = useState(false);
  const [search, setSearch] = useState(() => (params.get('q') ?? '').slice(0, 120));
  const [selected, setSelected] = useState<{ name: string; version: string }>();
  const { data, loading, error } = useQuery<{ getLocations: string[] }>(GET_LOCATIONS, { variables: { version } });
  const locations = data?.getLocations ?? [];
  const filtered = useMemo(() => locations.filter(name => name.toLowerCase().includes(catalogSearch(search))), [locations, search]);
  const groups = new Map<string, string[]>();
  for (const location of filtered) {
    const words = location.toLowerCase().split('-');
    const kind = areaKinds.find(option => option.words.some(word => words.includes(word))) ?? other;
    const group = groups.get(kind.label);
    if (group) group.push(location);
    else groups.set(kind.label, [location]);
  }
  const region = capitalizeSlug(getRegionAndGame(version).region.replace(/^(original|extended|updated|letsgo)-/, '').replace(/-central$/, ''));

  return <EncyclopediaPage accent="location">
    <EncyclopediaHero eyebrow={`Region explorer · ${region}`} title="Location Dex"
      description={`Explore recorded areas and wild encounters in Pokémon ${versionLabel(version)}.`} count={data ? locations.length : undefined} unit="areas" icon={Compass} />
    <div className={ui.toolbar} role="search" aria-label="Location filters">
      <SearchInput label="Search locations" value={search} onChange={setSearch} />
      <button type="button" className={ui.controlButton} aria-haspopup="dialog" aria-expanded={selector} aria-label={`Game version: ${versionLabel(version)}`} onClick={() => setSelector(true)}>
        <span className={styles.versionDot} style={{ background: VERSION_COLORS[version] }} aria-hidden="true" />{versionLabel(version)}<ChevronDown size={16} aria-hidden="true" />
      </button>
    </div>
    {!loading && !error && <Results total={filtered.length} unit="matching areas" />}
    <CatalogState loading={loading} error={!!error} empty={!filtered.length} noun="locations">
      <ResultTransition identity={version}>
        <div className={styles.groups}>{[...areaKinds, other].filter(kind => groups.has(kind.label)).map(({ label, icon: Icon }) => <section key={label}>
          <h2><Icon size={17} aria-hidden="true" />{label}</h2>
          <div className={ui.grid}>{groups.get(label)?.map(location => <button key={location} type="button"
            aria-haspopup="dialog" className={`${ui.entry} ${styles.location}`} onClick={() => setSelected({ name: location, version })}>
            <EntryIcon icon={Icon} /><strong>{capitalizeSlug(location)}</strong><RowArrow />
          </button>)}</div>
        </section>)}</div>
      </ResultTransition>
    </CatalogState>
    {selector && <GameVersionSelector version={version} onSelect={value => { setVersion(value); setSelector(false); setSelected(undefined); }} onClose={() => setSelector(false)} allowAll={false} />}
    <DetailDrawer accent="location" label="Encounter details" title={selected && capitalizeSlug(selected.name)} artwork={<EntryIcon icon={MapPin} />}
      metadata={selected && <Label>{versionLabel(selected.version)}</Label>} onClose={() => setSelected(undefined)}>
      {selected && <Encounters key={`${selected.version}:${selected.name}`} location={selected.name} version={selected.version} />}
    </DetailDrawer>
  </EncyclopediaPage>;
}
