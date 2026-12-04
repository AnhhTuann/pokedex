import { GENERATION_VERSIONS } from '../App';
import { gql, useQuery } from '@apollo/client';
import { useSearchParams } from 'react-router-dom';
import { Flame, LayoutGrid, List, Shield, Sparkles, Swords } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CollectionState } from '../components/common/CollectionState';
import {
  CatalogState, DetailDrawer, DetailSection, EncyclopediaHero, EncyclopediaPage, ResultTransition, EntryHeading,
  EntryIcon, FilterSelect, Label, LoadMore, Results, SearchInput, StatDisplay, TypeBadge, ViewToggle, encyclopediaStyles as ui,
} from '../features/encyclopedia/Encyclopedia';
import { catalogLimit, catalogSearch, cleanText, generationOptions, sortMoveCatalog, type MoveSort } from '../features/encyclopedia/catalog';
import { typeIcons } from '../features/encyclopedia/typeIcons';
import { capitalizeSlug, getTypeBadgeColor } from '../lib/utils';
import { catalogSearchMatches, catalogDisplayName } from '../lib/displayName';
import type { VersionMoveProperties } from '../features/pokemon-detail/detailData';
import type { Move } from '../types';
import { TYPE_LIST } from '../utils/typeMatchups';
import styles from '../styles/pages/MoveDex.module.scss';
import type { CSSProperties } from 'react';

const GET_MOVES = gql`
  query GetMoveCatalog($limit: Int!) {
    getAllMoves(limit: $limit) {
      totalCount
      results { name type power accuracy pp generation damageClass }
    }
  }
`;
const GET_MOVE_TEXT = gql`
  query GetMoveCatalogText($search: String!, $limit: Int!) {
    getAllMoves(search: $search, limit: $limit) { results { name description effect } }
  }
`;

const GET_MOVE_HISTORY = gql`
  query GetMoveVersionProperties($name: String!, $version: String!) {
    moveVersionProperties(name: $name, version: $version) {
      type damageClass power accuracy pp priority effectChance categoryRule description effect effectScope
    }
  }
`;
const GET_SPECIAL_MOVES = gql`
  query GetSpecialMoveReferences {
    specialMoveReferences { sourceId name classification }
  }
`;
type MoveReference = { sourceId: number; name: string; classification: string };

function SpecialMoveCatalog({ search }: { search: string }) {
  const [open, setOpen] = useState(false);
  const { data, loading, error } = useQuery<{ specialMoveReferences: MoveReference[] }>(GET_SPECIAL_MOVES, { skip: !open });
  const entries = data?.specialMoveReferences.filter(move => move.name.includes(catalogSearch(search))) ?? [];
  return <details onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>Special move reference</summary>
    <CatalogState loading={loading} error={!!error} empty={!entries.length} noun="reference moves">
      <ul className={ui.detailList}>{entries.map(move => <li key={move.sourceId} className={ui.detailRow}>
        <strong>{catalogDisplayName(move.name, 'move')}</strong><Label>{capitalizeSlug(move.classification)}</Label>
      </li>)}</ul>
    </CatalogState>
  </details>;
}

function MoveHistory({ name }: { name: string }) {
  const [version, setVersion] = useState('');
  const { data, loading, error } = useQuery<{ moveVersionProperties: VersionMoveProperties | null }>(GET_MOVE_HISTORY, {
    variables: { name, version }, skip: !version,
  });
  const entry = data?.moveVersionProperties;
  const effect = cleanText(entry?.effect?.replaceAll('$effect_chance', String(entry?.effectChance ?? 'unknown')));
  return <>
    <FilterSelect label="Game version" value={version} onChange={setVersion}>
      <option value="">Choose a game</option>
      {GENERATION_VERSIONS.flatMap(group => group.rows.flatMap(row => row.games)).map(game =>
        <option value={game.name} key={game.name}>{game.label}</option>)}
    </FilterSelect>
    {version && <DetailSection title="Version properties">
      {loading ? <p role="status">Loading version properties…</p> : error ? <p role="alert">Could not load version properties.</p>
        : entry ? <>
          <p className={ui.muted}>PokéAPI snapshot and changelog · {entry.categoryRule === 'type-based' ? 'Type-based' : 'Move-based'} damage category</p>
          <StatDisplay entries={[
            { label: 'Type', value: entry.type && capitalizeSlug(entry.type) },
            { label: 'Category', value: entry.damageClass && capitalizeSlug(entry.damageClass) },
            { label: 'Power', value: entry.power }, { label: 'Accuracy', value: accuracy(entry.accuracy) },
            { label: 'PP', value: entry.pp }, { label: 'Priority', value: entry.priority },
          ]} />
          {entry.description && <p>{cleanText(entry.description)}</p>}
          <p>{entry.effectScope === 'historical-excerpt' && <strong>Historical effect excerpt. </strong>}{effect ?? 'Battle effect unrecorded.'}</p>
        </> : <p>Version properties are unavailable in the source.</p>}
    </DetailSection>}
  </>;
}

const categories = { physical: Swords, special: Sparkles, status: Shield };
const modes = [{ value: 'grid', label: 'Grid', icon: LayoutGrid }, { value: 'table', label: 'Table', icon: List }] as const;
const pageSize = 30;
const accuracy = (value?: number | null) => value == null ? '—' : `${value}%`;

function ClassBadge({ name }: { name?: string }) {
  if (!name) return null;
  const Icon = categories[name as keyof typeof categories];
  return <span className={styles.category} data-class={name}>{Icon && <Icon size={12} aria-hidden="true" />}{capitalizeSlug(name)}</span>;
}

function MoveStats({ move, inline }: { move: Move; inline?: boolean }) {
  return <StatDisplay inline={inline} entries={[{ label: 'Power', value: move.power }, { label: 'Accuracy', value: accuracy(move.accuracy) }, { label: 'PP', value: move.pp }]} />;
}

function MoveText({ name }: { name: string }) {
  const { data, loading, error } = useQuery<{ getAllMoves: { results: Move[] } }>(GET_MOVE_TEXT, {
    variables: { search: name, limit: catalogLimit },
  });
  const move = data?.getAllMoves.results.find(entry => entry.name === name);
  const description = cleanText(move?.description);
  const effect = cleanText(move?.effect);
  if (loading) return <p className={ui.muted} role="status">Loading move details…</p>;
  if (error) return <CollectionState kind="error">Could not load move descriptions.</CollectionState>;
  return <>
    <DetailSection title="Game description"><p>{description ?? 'No game description recorded.'}</p></DetailSection>
    <DetailSection title="Battle effect"><p>{effect ?? 'No battle effect description recorded.'}</p></DetailSection>
  </>;
}

export default function MoveDex() {
  const [params] = useSearchParams();
  const [search, setSearch] = useState(() => (params.get('q') ?? '').slice(0, 120));
  const [generation, setGeneration] = useState('');
  const [type, setType] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState<MoveSort>('name');
  const [mode, setMode] = useState<'grid' | 'table'>('grid');
  const [limit, setLimit] = useState(pageSize);
  const [selected, setSelected] = useState<Move>();
  const { data, loading, error } = useQuery<{ getAllMoves: { totalCount: number; results: Move[] } }>(GET_MOVES, { variables: { limit: catalogLimit } });
  const catalog = data?.getAllMoves;
  const capped = Boolean(catalog && catalog.totalCount > catalog.results.length);
  const filtered = useMemo(() => sortMoveCatalog((catalog?.results ?? []).filter(move =>
    catalogSearchMatches(move.name, catalogDisplayName(move.name, 'move'), search) && (!generation || move.generation === Number(generation))
      && (!type || move.type === type) && (!category || move.damageClass === category),
  ), sort), [catalog, search, generation, type, category, sort]);
  const rows = filtered.slice(0, limit);
  const change = <T,>(setter: (value: T) => void, value: T) => { setter(value); setLimit(pageSize); };

  return <EncyclopediaPage accent="move">
    <EncyclopediaHero eyebrow="Battle techniques" title="Move Dex" description="Compare move power, accuracy and PP, then look up the full battle effect." count={catalog?.totalCount} unit="moves" icon={Flame} />
    <div className={ui.toolbar} role="search" aria-label="Move filters">
      <SearchInput label="Search moves" value={search} onChange={value => change(setSearch, value)} />
      <FilterSelect label="Generation" value={generation} onChange={value => change(setGeneration, value)}>
        <option value="">All generations</option>{generationOptions().map(gen => <option key={gen} value={gen}>Gen {gen}</option>)}
      </FilterSelect>
      <FilterSelect label="Type" value={type} onChange={value => change(setType, value)}>
        <option value="">All types</option>{TYPE_LIST.map(name => <option key={name} value={name}>{capitalizeSlug(name)}</option>)}
      </FilterSelect>
      <FilterSelect label="Category" value={category} onChange={value => change(setCategory, value)}>
        <option value="">All categories</option>{Object.keys(categories).map(name => <option key={name} value={name}>{capitalizeSlug(name)}</option>)}
      </FilterSelect>
      <FilterSelect label="Sort by" value={sort} onChange={value => change(setSort, value as MoveSort)}>
        <option value="name">Name · A–Z</option><option value="power">Highest power</option><option value="accuracy">Highest accuracy</option><option value="pp">Highest PP</option>
      </FilterSelect>
      <ViewToggle value={mode} onChange={setMode} options={modes} />
    </div>
    {!loading && !error && !capped && <Results total={filtered.length} visible={rows.length} unit="matching moves" />}
    {capped ? <CollectionState kind="error">The catalog exceeds the API limit. Complete sorting and filtering are unavailable.</CollectionState> :
      <CatalogState loading={loading} error={!!error} empty={!rows.length} noun="moves">
        <ResultTransition identity={`${mode}:${generation}:${type}:${category}:${sort}`}>
          {mode === 'grid' ? <div className={ui.grid}>
            {rows.map(move => <button type="button" key={move.name} className={ui.entry} aria-haspopup="dialog" onClick={() => setSelected(move)}
              style={{ '--entry-type': getTypeBadgeColor(move.type) } as CSSProperties}>
              <EntryHeading artwork={<EntryIcon icon={typeIcons[move.type] ?? Flame} type={move.type} />}>{catalogDisplayName(move.name, 'move')}</EntryHeading>
              <span className={ui.badges}><TypeBadge type={move.type} /><ClassBadge name={move.damageClass} /></span>
              <MoveStats move={move} inline />
            </button>)}
          </div> : <div className={ui.tableRegion} role="region" aria-label="Move table" tabIndex={0}>
            <table className={`${ui.table} ${styles.table}`}>
              <thead><tr>{['Move', 'Type', 'Category', 'Power', 'Accuracy', 'PP'].map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
              <tbody>{rows.map(move => <tr key={move.name}>
                <td><button type="button" aria-haspopup="dialog" onClick={() => setSelected(move)}>{catalogDisplayName(move.name, 'move')}</button></td>
                <td><TypeBadge type={move.type} /></td><td><ClassBadge name={move.damageClass} /></td>
                <td>{move.power ?? '—'}</td><td>{accuracy(move.accuracy)}</td><td>{move.pp ?? '—'}</td>
              </tr>)}</tbody>
            </table>
          </div>}
        </ResultTransition>
        {rows.length < filtered.length && <LoadMore onClick={() => setLimit(value => value + pageSize)} />}
      </CatalogState>}
    <SpecialMoveCatalog search={search} />
    <DetailDrawer accent="move" label="Move details" title={selected && catalogDisplayName(selected.name, 'move')} onClose={() => setSelected(undefined)}
      artwork={selected && <EntryIcon icon={typeIcons[selected.type] ?? Flame} type={selected.type} />}
      metadata={selected && <><TypeBadge type={selected.type} /><ClassBadge name={selected.damageClass} />{selected.generation && <Label>Gen {selected.generation}</Label>}</>}>
      {selected && <><MoveStats move={selected} /><MoveText name={selected.name} /><MoveHistory key={selected.name} name={selected.name} /></>}
    </DetailDrawer>
  </EncyclopediaPage>;
}
