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
    move.name.toLowerCase().includes(catalogSearch(search)) && (!generation || move.generation === Number(generation))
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
              <EntryHeading artwork={<EntryIcon icon={typeIcons[move.type] ?? Flame} type={move.type} />}>{capitalizeSlug(move.name)}</EntryHeading>
              <span className={ui.badges}><TypeBadge type={move.type} /><ClassBadge name={move.damageClass} /></span>
              <MoveStats move={move} inline />
            </button>)}
          </div> : <div className={ui.tableRegion} role="region" aria-label="Move table" tabIndex={0}>
            <table className={`${ui.table} ${styles.table}`}>
              <thead><tr>{['Move', 'Type', 'Category', 'Power', 'Accuracy', 'PP'].map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
              <tbody>{rows.map(move => <tr key={move.name}>
                <td><button type="button" aria-haspopup="dialog" onClick={() => setSelected(move)}>{capitalizeSlug(move.name)}</button></td>
                <td><TypeBadge type={move.type} /></td><td><ClassBadge name={move.damageClass} /></td>
                <td>{move.power ?? '—'}</td><td>{accuracy(move.accuracy)}</td><td>{move.pp ?? '—'}</td>
              </tr>)}</tbody>
            </table>
          </div>}
        </ResultTransition>
        {rows.length < filtered.length && <LoadMore onClick={() => setLimit(value => value + pageSize)} />}
      </CatalogState>}
    <DetailDrawer accent="move" label="Move details" title={selected && capitalizeSlug(selected.name)} onClose={() => setSelected(undefined)}
      artwork={selected && <EntryIcon icon={typeIcons[selected.type] ?? Flame} type={selected.type} />}
      metadata={selected && <><TypeBadge type={selected.type} /><ClassBadge name={selected.damageClass} />{selected.generation && <Label>Gen {selected.generation}</Label>}</>}>
      {selected && <><MoveStats move={selected} /><MoveText name={selected.name} /></>}
    </DetailDrawer>
  </EncyclopediaPage>;
}
