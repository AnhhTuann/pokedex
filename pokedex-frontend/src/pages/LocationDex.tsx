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
import { catalogDisplayName, catalogSearchMatches, pokemonDisplayName } from '../lib/displayName';
import { capitalizeSlug } from '../lib/utils';
import type { PokemonListItem } from '../types';
import { encounterLevel, encounterRate, type EncounterMetadata } from '../features/pokemon-detail/LocationList';
import styles from '../styles/pages/LocationDex.module.scss';

const KNOWN_GAMES = new Set(GENERATION_VERSIONS.flatMap(group => group.rows.flatMap(row => row.games.map(game => game.name))));
const GET_ENCOUNTER_VERSIONS = gql`query GetEncounterVersions { getEncounterVersions }`;
const GET_LOCATIONS = gql`
  query GetLocations($version: String!) { getLocations(version: $version) }
`;
const GET_ENCOUNTERS = gql`
  query GetLocationEncounters($locationName: String!, $version: String!) {
    getLocationEncounters(locationName: $locationName, version: $version) {
      id versionName method minLevel maxLevel chance conditions region location
      pokemon { id name types image category }
    }
  }
`;

interface Encounter extends EncounterMetadata {
  id: number;
  versionName: string;
  region?: string | null;
  location?: string | null;
  pokemon?: PokemonListItem | null;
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
  return GENERATION_VERSIONS.flatMap(group => group.rows.flatMap(row => row.games)).find(game => game.name === version)?.label ?? catalogDisplayName(version, 'game');
}

function Encounters({ location, version }: { location: string; version: string }) {
  const { data, loading, error } = useQuery<{ getLocationEncounters: Encounter[] }>(GET_ENCOUNTERS, {
    variables: { locationName: location, version },
  });
  const rows = data?.getLocationEncounters ?? [];
  const groups = new Map<string, Encounter[]>();
  for (const encounter of rows) {
    const method = encounter.method || 'Method unrecorded';
    const slots = groups.get(method) ?? [];
    slots.push(encounter);
    groups.set(method, slots);
  }
  return <CatalogState loading={loading} error={!!error} empty={!rows.length} noun="encounters">
    {[...groups].map(([method, encounters]) => {
      const Icon = method.includes('rod') || method.includes('fish') ? Fish : method.includes('surf') ? Waves : method === 'walk' ? Footprints : MapPin;
      return <DetailSection key={method} title={capitalizeSlug(method)}>
        <ul className={ui.detailList}>{encounters.map(encounter => {
          const { pokemon, conditions } = encounter;
          return <li key={encounter.id} className={ui.detailRow}>
            <Sprite src={pokemon?.image} fallback={Icon} />
            <div><strong>{pokemon ? pokemonDisplayName(pokemon.name) : 'Pokémon unrecorded'}</strong>
              <span className={ui.badges}>
                {pokemon?.types.map(type => <TypeBadge key={type} type={type} />)}
                <Label>{encounterLevel(encounter)}</Label>
                {conditions == null ? <Label>Conditions unrecorded</Label>
                  : conditions.map(condition => <Label key={condition}>{capitalizeSlug(condition)}</Label>)}
              </span>
            </div>
            <span className={styles.rate}>{encounterRate(encounter)}</span>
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
    return requested && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(requested)
      ? requested : 'platinum';
  });
  const [selector, setSelector] = useState(false);
  const [search, setSearch] = useState(() => (params.get('q') ?? '').slice(0, 120));
  const [selected, setSelected] = useState<{ name: string; version: string }>();
  const [referenceArea, setReferenceArea] = useState(() => params.get('area') ?? (params.has('version') ? params.get('q') : null));
  const { data, loading, error } = useQuery<{ getLocations: string[] }>(GET_LOCATIONS, { variables: { version } });
  const encounterVersions = useQuery<{ getEncounterVersions: string[] }>(GET_ENCOUNTER_VERSIONS, { skip: !selector });
  const extraVersions = encounterVersions.data?.getEncounterVersions.filter(value => !KNOWN_GAMES.has(value));
  const locations = data?.getLocations ?? [];
  const activeArea = selected ?? (referenceArea && locations.includes(referenceArea) ? { name: referenceArea, version } : undefined);
  function closeArea() {
    setReferenceArea(null);
    setSelected(undefined);
  }
  const filtered = useMemo(() => locations.filter(name => catalogSearchMatches(name, catalogDisplayName(name, 'location'), search)), [locations, search]);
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
    <CatalogState loading={loading} error={!!error} empty={!filtered.length} noun={search ? "matching locations" : "locations recorded by the source"}>
      <ResultTransition identity={version}>
        <div className={styles.groups}>{[...areaKinds, other].filter(kind => groups.has(kind.label)).map(({ label, icon: Icon }) => <section key={label}>
          <h2><Icon size={17} aria-hidden="true" />{label}</h2>
          <div className={ui.grid}>{groups.get(label)?.map(location => <button key={location} type="button"
            aria-haspopup="dialog" className={`${ui.entry} ${styles.location}`} onClick={() => setSelected({ name: location, version })}>
            <EntryIcon icon={Icon} /><strong>{catalogDisplayName(location, 'location')}</strong><RowArrow />
          </button>)}</div>
        </section>)}</div>
      </ResultTransition>
    </CatalogState>
    {selector && <GameVersionSelector version={version} extraVersions={extraVersions} onSelect={value => { setVersion(value); setSelector(false); closeArea(); }} onClose={() => setSelector(false)} allowAll={false} />}
    <DetailDrawer accent="location" label="Encounter details" title={activeArea && catalogDisplayName(activeArea.name, 'location')} artwork={<EntryIcon icon={MapPin} />}
      metadata={activeArea && <Label>{versionLabel(activeArea.version)}</Label>} onClose={closeArea}>
      {activeArea && <Encounters key={`${activeArea.version}:${activeArea.name}`} location={activeArea.name} version={activeArea.version} />}
    </DetailDrawer>
  </EncyclopediaPage>;
}
