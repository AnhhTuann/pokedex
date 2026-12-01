import { gql, useQuery } from '@apollo/client';
import { useMemo, useState } from 'react';
import { getTypeBadgeStyle } from '../../lib/utils';
import { detailName, usePokeResource, type DetailMove, type PokemonMetadata } from './detailData';
import styles from '../../styles/features/PokemonDetailDialog.module.scss';

const GET_VERSIONED_LEARNSET = gql`
  query GetVersionedLearnset($id: Int!, $version: String!) {
    pokemonLearnset(id: $id, version: $version) {
      name learnMethod levelLearnedAt sourceOrder
    }
  }
`;

const methods: Record<string, string> = { 'level-up': 'Level up', tm: 'TM', hm: 'HM', machine: 'TM / HM', egg: 'Egg', tutor: 'Tutor' };

export function MoveList({ pokemonId, moves, metadata, metadataLoading, versions, version, onVersion }: {
  pokemonId: number;
  moves: DetailMove[];
  metadata?: PokemonMetadata;
  metadataLoading: boolean;
  versions: string[];
  version: string;
  onVersion: (version: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');
  const selected = version === 'ALL' ? '' : version;
  const stored = useQuery<{ pokemonLearnset: DetailMove[] | null }>(GET_VERSIONED_LEARNSET, {
    variables: { id: pokemonId, version: selected }, skip: !selected,
  });
  const recordedMoves = selected ? stored.data?.pokemonLearnset : null;
  const versionResource = usePokeResource<{ version_group: { name: string } }>(
    selected && !recordedMoves ? `version/${encodeURIComponent(selected)}/` : undefined,
  );
  const group = versionResource.data?.version_group.name;
  const versionMoves = useMemo(() => {
    if (recordedMoves) return recordedMoves;
    if (selected && (!metadata || !group)) return [];
    if (!metadata || (!group && moves.length)) return moves;
    const details = new Map(moves.map(move => [move.name, move]));
    return metadata.moves.flatMap(({ move, version_group_details }) =>
      [...new Map(version_group_details.filter(entry => !group || entry.version_group.name === group)
        .map(entry => [`${entry.move_learn_method.name}:${entry.level_learned_at}`, entry])).values()].map(entry => ({
        ...details.get(move.name),
        name: move.name,
        learnMethod: entry.move_learn_method.name,
        levelLearnedAt: entry.level_learned_at,
      })),
    );
  }, [group, metadata, moves, selected, recordedMoves]);
  const choices = [...new Set([...versions, ...(selected ? [selected] : [])])].filter(value => value !== 'ALL');
  const availableMethods = [...new Set(versionMoves.flatMap(move => move.learnMethod ? [move.learnMethod] : []))];
  const method = availableMethods.includes(filter) ? filter : '';
  const shown = versionMoves.filter(move =>
    (!method || move.learnMethod === method) && detailName(move.name).toLowerCase().includes(search.trim().toLowerCase()),
  ).sort((a, b) => (a.levelLearnedAt ?? 0) - (b.levelLearnedAt ?? 0) ||
    (a.sourceOrder ?? Infinity) - (b.sourceOrder ?? Infinity) || a.name.localeCompare(b.name));

  return (
    <section className={styles.panel}>
      <div className={styles.panelHeading}>
        <h3>Learnset</h3>
        {!!choices.length && <select aria-label="Learnset game version" value={selected} onChange={event => onVersion(event.target.value)}>
          <option value="">All versions</option>
          {choices.map(value => <option key={value} value={value}>{detailName(value)}</option>)}
        </select>}
      </div>
      {selected && (
        <p className={styles.muted} role="status">
          {recordedMoves || group && metadata ? detailName(selected) : (stored.loading || versionResource.loading || metadataLoading)
            ? 'Loading version learnset…' : `Version learnset unavailable for ${detailName(selected)}.`}
        </p>
      )}
      <div className={styles.filters}>
        <input type="search" aria-label="Search moves" placeholder="Search moves" value={search} onChange={event => setSearch(event.target.value)} />
        <select aria-label="Learn method" value={method} onChange={event => setFilter(event.target.value)}>
          <option value="">All learn methods</option>
          {availableMethods.map(value => <option key={value} value={value}>{methods[value] ?? detailName(value)}</option>)}
        </select>
      </div>
      {shown.length ? (
        <div className={styles.tableWrapper} tabIndex={0} role="region" aria-label="Learnset table">
          <table className={styles.movesTable}>
            <thead><tr>{['Move', 'Type', 'Category', 'Power', 'Acc.', 'PP'].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
            <tbody>
              {shown.map((move, index) => (
                <tr key={`${move.name}-${move.learnMethod}-${move.levelLearnedAt}-${index}`}>
                  <td>
                    {move.description || move.effect ? (
                      <details>
                        <summary>{detailName(move.name)}</summary>
                        {move.description && <p>{move.description}</p>}
                        {move.effect && move.effect !== move.description && <p>{move.effect}</p>}
                      </details>
                    ) : <strong>{detailName(move.name)}</strong>}
                    {move.learnMethod && <small>{methods[move.learnMethod] ?? detailName(move.learnMethod)}{move.learnMethod === 'level-up' && move.levelLearnedAt != null && ` · Lv. ${move.levelLearnedAt}`}</small>}
                  </td>
                  <td>{move.type ? <span className={styles.badge} style={getTypeBadgeStyle(move.type)}>{move.type}</span> : '—'}</td>
                  <td>{move.damageClass ? detailName(move.damageClass) : '—'}</td>
                  <td>{move.power ?? '—'}</td><td>{move.accuracy ?? '—'}</td><td>{move.pp ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className={styles.muted}>No moves match the current selection.</p>}
    </section>
  );
}
