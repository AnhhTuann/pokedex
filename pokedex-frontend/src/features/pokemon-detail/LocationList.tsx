import { catalogDisplayName } from '../../lib/displayName';
import { gql, useQuery } from '@apollo/client';
import { MapPin } from 'lucide-react';
import { detailName } from './detailData';
import styles from '../../styles/features/PokemonDetailDialog.module.scss';

const GET_ENCOUNTERS = gql`
  query GetPokemonDetailEncounters($id: Int!) {
    pokemon(id: $id) {
      encounters {
        id locationName versionName method minLevel maxLevel chance conditions
      }
    }
  }
`;

export interface EncounterMetadata {
  method?: string | null;
  minLevel?: number | null;
  maxLevel?: number | null;
  chance?: number | null;
  conditions?: string[] | null;
}

export function encounterLevel({ minLevel, maxLevel }: EncounterMetadata) {
  if (minLevel == null) return maxLevel == null ? 'Level unrecorded' : `Max Lv. ${maxLevel}`;
  if (maxLevel == null) return `Min Lv. ${minLevel}`;
  return `Lv. ${minLevel}${minLevel !== maxLevel ? `–${maxLevel}` : ''}`;
}

export function encounterRate({ method, chance }: EncounterMetadata) {
  return chance == null || (method == null && chance === 0) ? 'Rate unrecorded' : `${chance}%`;
}

type Encounter = EncounterMetadata & { id: number; locationName: string; versionName: string };

export function LocationList({ id, versions, version, onVersion }: {
  id: number;
  versions: string[];
  version: string;
  onVersion: (version: string) => void;
}) {
  const { data, loading, error } = useQuery<{ pokemon: { encounters: Encounter[] } | null }>(GET_ENCOUNTERS, {
    variables: { id },
  });
  const rows = data?.pokemon?.encounters ?? [];
  const selected = version.toLowerCase() === 'all' ? '' : version.toLowerCase();
  const choices = [...new Set([...versions, ...rows.map(row => row.versionName), ...(selected ? [selected] : [])])]
    .filter(value => value.toLowerCase() !== 'all');
  const areas = new Map<string, Encounter[]>();
  for (const row of rows) {
    if (selected && row.versionName !== selected) continue;
    const slots = areas.get(row.locationName) ?? [];
    slots.push(row);
    areas.set(row.locationName, slots);
  }

  return (
    <section className={styles.panel}>
      <div className={styles.panelHeading}>
        <h3>Encounters</h3>
        {!!choices.length && <select aria-label="Encounter game version" value={selected} onChange={event => onVersion(event.target.value)}>
          <option value="">All versions</option>
          {choices.map(value => <option key={value} value={value}>{catalogDisplayName(value, 'game')}</option>)}
        </select>}
      </div>
      {areas.size > 0 ? <ul className={styles.locationList}>
        {[...areas].map(([area, slots]) => <li key={area}>
          <MapPin size={16} aria-hidden="true" />
          <details>
            <summary>{catalogDisplayName(area, 'location')}</summary>
            <div className={styles.encounterDetails}>
              <ul>{slots.map(slot => <li key={slot.id}>
                {catalogDisplayName(slot.versionName, 'game')} · {slot.method ? detailName(slot.method) : 'Method unrecorded'} · {encounterLevel(slot)} · {encounterRate(slot)}
                {slot.conditions == null ? <small>Conditions unrecorded</small>
                  : slot.conditions.length > 0 && <small>{slot.conditions.map(detailName).join(' · ')}</small>}
              </li>)}</ul>
            </div>
          </details>
        </li>)}
      </ul> : <p className={styles.muted} role="status">
        {loading ? 'Loading encounters…' : error ? 'Could not load recorded encounters.' : 'Encounter information is unavailable in the source for this Pokémon and game selection.'}
      </p>}
    </section>
  );
}
