import { gql, useQuery } from '@apollo/client';
import { MapPin } from 'lucide-react';
import { useState } from 'react';
import { detailName, usePokeResource } from './detailData';
import styles from '../../styles/features/PokemonDetailDialog.module.scss';

const GET_LOCATIONS = gql`
  query GetPokemonDetailLocations($id: Int!, $version: String) {
    pokemon(id: $id) { locations(version: $version) }
  }
`;

const GET_LOCAL_RATES = gql`
  query GetPokemonDetailLocalRates($locationName: String!, $version: String!) {
    getLocationEncounters(locationName: $locationName, version: $version) { id pokemonId method chance }
  }
`;

function LocalRate({ area, version, pokemonId }: { area: string; version: string; pokemonId: number }) {
  const [open, setOpen] = useState(false);
  const { data, loading, error } = useQuery<{
    getLocationEncounters: { id: number; pokemonId: number; method?: string | null; chance?: number | null }[];
  }>(GET_LOCAL_RATES, { variables: { locationName: area, version }, skip: !open });
  // The existing API represents a missing chance as zero.
  const rates = data?.getLocationEncounters.filter(entry => entry.pokemonId === pokemonId && (entry.chance ?? 0) > 0) ?? [];
  return (
    <details onToggle={event => setOpen(event.currentTarget.open)}>
      <summary>{detailName(area)}</summary>
      <div className={styles.encounterDetails}>
        {rates.length ? <ul>{rates.map(rate => <li key={rate.id}>
          {rate.method ? `${detailName(rate.method)} · ` : ''}{rate.chance}%
        </li>)}</ul> : <span className={styles.muted} role="status">
          {loading ? 'Loading encounter rates…' : error ? 'Could not load encounter rates.' : 'No encounter rate recorded.'}
        </span>}
      </div>
    </details>
  );
}

type EncounterArea = {
  location_area: { name: string };
  version_details: {
    version: { name: string };
    max_chance?: number | null;
    encounter_details: { chance: number; min_level: number; max_level: number; method: { name: string }; condition_values: { name: string }[] }[];
  }[];
};

export function LocationList({ id, locations, versions, version, onVersion }: {
  id: number;
  locations: string[];
  versions: string[];
  version: string;
  onVersion: (version: string) => void;
}) {
  const scoped = useQuery<{ pokemon: { locations?: string[] | null } | null }>(GET_LOCATIONS, {
    variables: { id, version },
    skip: !version,
  });
  const encounters = usePokeResource<EncounterArea[]>(`pokemon/${id}/encounters`);
  const matches = new Map((encounters.data ?? []).map(area => [
    area.location_area.name,
    area.version_details.filter(entry => !version || entry.version.name === version),
  ]));
  const areas = [...new Set([
    ...(version ? scoped.data?.pokemon?.locations ?? [] : locations),
    ...[...matches].filter(([, entries]) => entries.length).map(([name]) => name),
  ])].sort();
  const choices = [...new Set([...versions, ...(version ? [version] : [])])];

  return (
    <section className={styles.panel}>
      <div className={styles.panelHeading}>
        <h3>Wild encounters</h3>
        {!!choices.length && <select aria-label="Encounter game version" value={version} onChange={event => onVersion(event.target.value)}>
          <option value="">All versions</option>
          {choices.map(value => <option key={value} value={value}>{detailName(value)}</option>)}
        </select>}
      </div>
      {!!areas.length ? <ul className={styles.locationList}>
        {areas.map(area => {
          const entries = matches.get(area) ?? [];
          return <li key={area}>
            <MapPin size={16} aria-hidden="true" />
            {entries.length ? <details>
              <summary>{detailName(area)}
                {version && entries[0]?.max_chance != null && <span className={styles.locationRate}>{entries[0].max_chance}% max</span>}
              </summary>
              {entries.map(entry => <div key={entry.version.name} className={styles.encounterDetails}>
                <strong>{detailName(entry.version.name)}</strong>
                <ul>{entry.encounter_details.map((item, index) => <li key={index}>
                  {detailName(item.method.name)} · Lv. {item.min_level}{item.max_level !== item.min_level && `–${item.max_level}`} · {item.chance}%
                  {item.condition_values.length > 0 && <small>{item.condition_values.map(condition => detailName(condition.name)).join(' · ')}</small>}
                </li>)}</ul>
              </div>)}
            </details> : version ? <LocalRate key={version} area={area} version={version} pokemonId={id} /> : <span>{detailName(area)}</span>}
          </li>;
        })}
      </ul> : <p className={styles.muted} role="status">
        {scoped.loading || encounters.loading ? 'Loading encounters…' : scoped.error ? 'Could not load recorded encounters.' : 'No wild encounters recorded for this version.'}
      </p>}
    </section>
  );
}
