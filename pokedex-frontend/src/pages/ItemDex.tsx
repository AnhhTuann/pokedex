import { gql, useQuery } from '@apollo/client';
import { useSearchParams } from 'react-router-dom';
import { Backpack, LayoutGrid, List, ShoppingBag } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CollectionState } from '../components/common/CollectionState';
import {
  CatalogState, DetailDrawer, DetailSection, EncyclopediaHero, EncyclopediaPage, ResultTransition, EntryHeading, FilterSelect,
  Label, LoadMore, Results, SearchInput, Sprite, StatDisplay, ViewToggle, encyclopediaStyles as ui,
} from '../features/encyclopedia/Encyclopedia';
import { catalogLimit, catalogSearch, cleanText } from '../features/encyclopedia/catalog';
import { capitalizeSlug } from '../lib/utils';
import { catalogDisplayName, catalogSearchMatches } from '../lib/displayName';
import type { Item } from '../types';
import styles from '../styles/pages/ItemDex.module.scss';

const GET_ITEMS = gql`
  query GetItemCatalog($limit: Int!) {
    getAllItems(limit: $limit) {
      totalCount
      results { id name category pocket flavorText spriteUrl }
    }
  }
`;
const GET_ITEM_DETAIL = gql`
  query GetItemCatalogDetail($search: String!, $limit: Int!) {
    getAllItems(search: $search, limit: $limit) {
      results { id name cost flingPower flingEffect effect }
    }
  }
`;

const GET_ITEM_PRICES = gql`
  query GetItemVersionPrices($id: Int!) {
    itemVersionPrices(id: $id) { versionGroup currency purchasePrice sellPrice purchaseState }
  }
`;

type ItemPrice = {
  versionGroup: string; currency: string; purchasePrice: number | null; sellPrice: number | null; purchaseState: string;
};

const modes = [{ value: 'grid', label: 'Grid', icon: LayoutGrid }, { value: 'list', label: 'List', icon: List }] as const;
const pageSize = 30;

function ItemDetail({ item }: { item: Item }) {
  const { data, loading, error } = useQuery<{ getAllItems: { results: Item[] } }>(GET_ITEM_DETAIL, {
    variables: { search: item.name, limit: catalogLimit },
  });
  const prices = useQuery<{ itemVersionPrices: ItemPrice[] }>(GET_ITEM_PRICES, { variables: { id: item.id } });
  const priceRows = prices.data?.itemVersionPrices ?? [];
  const amount = (value: number | null, currency: string) =>
    value == null ? 'Unknown' : value === 0 ? '0' : `${value.toLocaleString()} ${capitalizeSlug(currency)}`;
  const details = data?.getAllItems.results.find(entry => entry.id === item.id);
  const description = cleanText(item.flavorText);
  const effect = cleanText(details?.effect);
  return <>
    <StatDisplay entries={[
      { label: 'Category', value: item.category ? capitalizeSlug(item.category) : null },
      { label: 'Bag pocket', value: item.pocket ? capitalizeSlug(item.pocket) : null },
      ...(details ? [
        { label: 'Fling power', value: details.flingPower },
        { label: 'Fling effect', value: details.flingEffect ? capitalizeSlug(details.flingEffect) : null },
      ] : []),
    ]} />
    <DetailSection title="Game prices">
      {item.pocket === 'key-items' && <p>Key item</p>}
      {prices.loading ? <p role="status">Loading prices…</p> : prices.error ? <p role="alert">Could not load prices.</p> :
        priceRows.length ? <ul className={ui.detailList}>{priceRows.map(row =>
          <li key={`${row.versionGroup}:${row.currency}`}>
            <strong>{catalogDisplayName(row.versionGroup, 'game')}</strong>
            <p>Buy · {row.purchaseState === 'non-purchasable' ? 'Non-purchasable' : amount(row.purchasePrice, row.currency)} · Sell · {row.sellPrice == null ? 'Non-sellable' : amount(row.sellPrice, row.currency)}</p>
          </li>)}</ul> : <p>Purchase and sell prices are unknown for this item.</p>}
    </DetailSection>
    {description && <DetailSection title="Game description"><p>{description}</p></DetailSection>}
    {effect && <DetailSection title="Effect"><p>{effect}</p></DetailSection>}
    {loading && <p className={ui.muted} role="status">Loading item details…</p>}
    {error && <CollectionState kind="error">Could not load item details.</CollectionState>}
    {!error && !loading && !description && !effect && <DetailSection title="Description"><p>No description or effect is recorded.</p></DetailSection>}
  </>;
}

export default function ItemDex() {
  const [params] = useSearchParams();
  const [search, setSearch] = useState(() => (params.get('q') ?? '').slice(0, 120));
  const [category, setCategory] = useState('');
  const [mode, setMode] = useState<'grid' | 'list'>('grid');
  const [limit, setLimit] = useState(pageSize);
  const [selected, setSelected] = useState<Item>();
  const { data, loading, error } = useQuery<{ getAllItems: { totalCount: number; results: Item[] } }>(GET_ITEMS, { variables: { limit: catalogLimit } });
  const catalog = data?.getAllItems;
  const capped = Boolean(catalog && catalog.results.length < catalog.totalCount);
  const categories = useMemo(() => [...new Set((catalog?.results ?? []).flatMap(item => item.category ? [item.category] : []))].sort(), [catalog]);
  const filtered = useMemo(() => (catalog?.results ?? []).filter(item =>
    catalogSearchMatches(item.name, catalogDisplayName(item.name, 'item'), search) && (!category || item.category === category),
  ), [catalog, search, category]);
  const rows = filtered.slice(0, limit);

  return <EncyclopediaPage accent="item">
    <EncyclopediaHero eyebrow="Bag inventory" title="Item Dex" description="Browse item sprites, bag categories and recorded effects." count={catalog?.totalCount} unit="items" icon={Backpack} />
    <div className={ui.toolbar} role="search" aria-label="Item filters">
      <SearchInput label="Search items" value={search} onChange={value => { setSearch(value); setLimit(pageSize); }} />
      <FilterSelect label="Category" value={category} onChange={value => { setCategory(value); setLimit(pageSize); }}>
        <option value="">All categories</option>{categories.map(value => <option key={value} value={value}>{capitalizeSlug(value)}</option>)}
      </FilterSelect>
      <ViewToggle value={mode} onChange={setMode} options={modes} />
    </div>
    {!loading && !error && !capped && <Results total={filtered.length} visible={rows.length} unit="matching items" />}
    {capped ? <CollectionState kind="error">Complete item filtering is unavailable because the catalog exceeds the API limit.</CollectionState> :
      <CatalogState loading={loading} error={!!error} empty={!rows.length} noun="items">
        <ResultTransition identity={`${mode}:${category}`}>
          <div className={`${ui.grid} ${mode === 'list' ? ui.list : styles.grid}`} data-view={mode}>
            {rows.map(item => <button type="button" key={item.id} aria-haspopup="dialog" className={`${ui.entry} ${styles.card}`} onClick={() => setSelected(item)}>
              <span className={styles.itemArt}><Sprite src={item.spriteUrl} fallback={ShoppingBag} pixel /></span>
              <span className={styles.itemText}>
                <EntryHeading>{catalogDisplayName(item.name, 'item')}</EntryHeading>
                {item.category && <Label>{capitalizeSlug(item.category)}</Label>}
                <span className={ui.summary} title={cleanText(item.flavorText) ?? 'No game description recorded.'}>
                  {cleanText(item.flavorText) ?? 'No game description recorded.'}
                </span>
              </span>
            </button>)}
          </div>
        </ResultTransition>
        {rows.length < filtered.length && <LoadMore onClick={() => setLimit(value => value + pageSize)} />}
      </CatalogState>}
    <DetailDrawer accent="item" label="Item details" title={selected && catalogDisplayName(selected.name, 'item')} onClose={() => setSelected(undefined)}
      artwork={selected && <span className={styles.drawerSprite}><Sprite src={selected.spriteUrl} fallback={ShoppingBag} pixel /></span>}
      metadata={selected?.category && <Label>{capitalizeSlug(selected.category)}</Label>}>
      {selected && <ItemDetail key={selected.id} item={selected} />}
    </DetailDrawer>
  </EncyclopediaPage>;
}
