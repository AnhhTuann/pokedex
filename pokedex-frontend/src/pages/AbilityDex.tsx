import { gql, useQuery } from '@apollo/client';
import { useSearchParams } from 'react-router-dom';
import { Brain, Zap } from 'lucide-react';
import { useState } from 'react';
import { CollectionState } from '../components/common/CollectionState';
import {
  CatalogState, DetailDrawer, DetailSection, EncyclopediaHero, EncyclopediaPage, ResultTransition, EntryHeading, EntryIcon,
  FilterSelect, Label, LoadMore, Results, SearchInput, Sprite, TypeBadge, encyclopediaStyles as ui,
} from '../features/encyclopedia/Encyclopedia';
import { catalogSearch, cleanText, generationOptions } from '../features/encyclopedia/catalog';
import { useDebounce } from '../hooks/useDebounce';
import { formatSpeciesId } from '../lib/utils';
import { catalogDisplayName, catalogSearchMatches } from '../lib/displayName';
import type { Ability } from '../types';
import styles from '../styles/pages/AbilityDex.module.scss';

const GET_ABILITIES = gql`
  query GetAllAbilities($gen: Int, $limit: Int, $offset: Int, $search: String) {
    getAllAbilities(gen: $gen, limit: $limit, offset: $offset, search: $search) {
      results { id name generation flavorText shortEffect effect pokemons { id name types image speciesId } }
      totalCount
    }
  }
`;
const ABILITY_COUNT = gql`query GetAbilityCatalogCount { getAllAbilities(limit: 0) { totalCount } }`;
const pageSize = 24;

function AbilityText({ ability }: { ability: Ability }) {
  const flavor = cleanText(ability.flavorText);
  const summary = cleanText(ability.shortEffect);
  const effect = cleanText(ability.effect);
  return <>
    {!flavor && !summary && !effect && <DetailSection title="Effect"><p>No effect or game description is recorded.</p></DetailSection>}
    {flavor && <DetailSection title="Game description"><p>{flavor}</p></DetailSection>}
    {summary && <DetailSection title="Effect summary"><p>{summary}</p></DetailSection>}
    {effect && effect !== summary && <DetailSection title="Full effect"><p>{effect}</p></DetailSection>}
  </>;
}

export default function AbilityDex() {
  const [params] = useSearchParams();
  const [search, setSearch] = useState(() => (params.get('q') ?? '').slice(0, 120));
  const [generation, setGeneration] = useState('');
  const [selected, setSelected] = useState<Ability>();
  const [pageFailure, setPageFailure] = useState('');
  const searchKey = useDebounce(catalogSearch(search), 250);
  const scope = `${generation}:${searchKey}`;
  const { data: count } = useQuery<{ getAllAbilities: { totalCount: number } }>(ABILITY_COUNT);
  const { data, loading, error, fetchMore } = useQuery<{ getAllAbilities: { results: Ability[]; totalCount: number } }>(GET_ABILITIES, {
    variables: { gen: generation ? Number(generation) : null, search: searchKey, offset: 0, limit: pageSize },
    notifyOnNetworkStatusChange: true,
  });
  const list = data?.getAllAbilities.results ?? [];
  const total = data?.getAllAbilities.totalCount ?? 0;

  async function loadMore() {
    if (loading) return;
    setPageFailure('');
    try {
      await fetchMore({ variables: { offset: list.length }, updateQuery: (previous, { fetchMoreResult }) => {
        if (!fetchMoreResult) return previous;
        const next = fetchMoreResult.getAllAbilities;
        const unique = new Map([...previous.getAllAbilities.results, ...next.results].map(record => [record.id, record]));
        return { getAllAbilities: { ...next, results: [...unique.values()] } };
      } });
    } catch {
      setPageFailure(scope);
    }
  }

  return <EncyclopediaPage accent="ability">
    <EncyclopediaHero eyebrow="Battle passives" title="Ability Dex" description="Find passive abilities and the Pokémon that can use them." count={count?.getAllAbilities.totalCount} unit="abilities" icon={Brain} />
    <div className={ui.toolbar} role="search" aria-label="Ability filters">
      <SearchInput label="Search abilities" value={search} onChange={setSearch} />
      <FilterSelect label="Generation" value={generation} onChange={setGeneration}>
        <option value="">All generations</option>{generationOptions(3).map(gen => <option key={gen} value={gen}>Gen {gen}</option>)}
      </FilterSelect>
    </div>
    {(!loading || list.length > 0) && !error && <Results total={total} visible={list.length} unit="matching abilities" />}
    <CatalogState loading={loading && !list.length} error={!!error && !list.length} empty={!list.length} noun="abilities">
      <ResultTransition identity={generation}>
        <div className={ui.grid}>{list.map(ability => {
          const summary = cleanText(ability.shortEffect) ?? cleanText(ability.flavorText) ?? cleanText(ability.effect);
          return <button type="button" key={ability.id} className={`${ui.entry} ${styles.card}`} aria-haspopup="dialog" onClick={() => setSelected(ability)}>
            <EntryHeading artwork={<EntryIcon icon={Zap} />}>{catalogDisplayName(ability.name, 'ability')}</EntryHeading>
            <span className={summary ? ui.summary : styles.unavailable} title={summary ?? 'Description unavailable'}>
              {summary ?? 'Description unavailable'}
            </span>
            <span className={`${ui.badges} ${styles.metadata}`}>
              {ability.generation && <Label>Gen {ability.generation}</Label>}
              <Label>{ability.pokemons.length} Pokémon</Label>
            </span>
          </button>;
        })}</div>
      </ResultTransition>
      {pageFailure === scope && <CollectionState kind="error">Could not load more abilities.</CollectionState>}
      {list.length < total && <LoadMore loading={loading} onClick={() => void loadMore()} />}
    </CatalogState>
    <DetailDrawer accent="ability" label="Ability details" title={selected && catalogDisplayName(selected.name, 'ability')} artwork={<EntryIcon icon={Brain} />}
      metadata={selected?.generation ? <Label>Generation {selected.generation}</Label> : undefined} onClose={() => setSelected(undefined)}>
      {selected && <>
        <AbilityText ability={selected} />
        <DetailSection title={`Associated Pokémon · ${selected.pokemons.length}`}>
          {selected.pokemons.length ? <ul className={ui.detailList}>{selected.pokemons.map(pokemon => <li key={pokemon.id} className={ui.detailRow}>
            <Sprite src={pokemon.image} /><div><strong>{catalogDisplayName(pokemon.name, 'pokemon')}</strong><span className={ui.badges}>{pokemon.types.map(type => <TypeBadge key={type} type={type} />)}</span></div>
            <span className={ui.muted}>{formatSpeciesId(pokemon.speciesId || pokemon.id)}</span>
          </li>)}</ul> : <p>No associated Pokémon are recorded.</p>}
        </DetailSection>
      </>}
    </DetailDrawer>
  </EncyclopediaPage>;
}
