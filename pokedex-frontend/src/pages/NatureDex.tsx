import { catalogDisplayName, pokemonDisplayName } from '../lib/displayName';
import { Flower2, LayoutGrid, Table2 } from 'lucide-react';
import { useState } from 'react';
import {
  CatalogState, EncyclopediaHero, EncyclopediaPage, ResultTransition, FilterSelect, Label, Results, SearchInput, Sprite, ViewToggle,
  encyclopediaStyles as ui,
} from '../features/encyclopedia/Encyclopedia';
import styles from '../styles/pages/NatureDex.module.scss';

interface NatureItem {
  name: string;
  up: string | null;
  down: string | null;
  likes: string | null;
  hates: string | null;
  desc: string;
  bestFor: Array<{ id: number; name: string }>;
}

const NATURES: NatureItem[] = [
  { name: 'Hardy',   up: null,          down: null,          likes: null,    hates: null,    desc: 'No stat change.',                             bestFor: [] },
  { name: 'Lonely',  up: 'Attack',      down: 'Defense',     likes: 'Spicy', hates: 'Sour',  desc: 'Physical power, less bulk.',                  bestFor: [{ id: 448, name: 'Lucario' }] },
  { name: 'Brave',   up: 'Attack',      down: 'Speed',       likes: 'Spicy', hates: 'Sweet', desc: 'Trick Room physical powerhouse.',              bestFor: [{ id: 376, name: 'Metagross' }] },
  { name: 'Adamant', up: 'Attack',      down: 'Sp. Attack',  likes: 'Spicy', hates: 'Dry',   desc: 'Best pure physical attacker.',                bestFor: [{ id: 445, name: 'Garchomp' }, { id: 392, name: 'Infernape' }] },
  { name: 'Naughty', up: 'Attack',      down: 'Sp. Defense', likes: 'Spicy', hates: 'Bitter',desc: 'Physical glass cannon.',                       bestFor: [{ id: 260, name: 'Swampert' }] },
  { name: 'Bold',    up: 'Defense',     down: 'Attack',      likes: 'Sour',  hates: 'Spicy', desc: 'Classic physical wall.',                      bestFor: [{ id: 242, name: 'Blissey' }, { id: 121, name: 'Starmie' }] },
  { name: 'Docile',  up: null,          down: null,          likes: null,    hates: null,    desc: 'No stat change.',                             bestFor: [] },
  { name: 'Relaxed', up: 'Defense',     down: 'Speed',       likes: 'Sour',  hates: 'Sweet', desc: 'Trick Room tank.',                            bestFor: [{ id: 376, name: 'Metagross' }, { id: 91, name: 'Cloyster' }] },
  { name: 'Impish',  up: 'Defense',     down: 'Sp. Attack',  likes: 'Sour',  hates: 'Dry',   desc: 'Physical wall, no special loss.',             bestFor: [{ id: 212, name: 'Scizor' }] },
  { name: 'Lax',     up: 'Defense',     down: 'Sp. Defense', likes: 'Sour',  hates: 'Bitter',desc: 'Physical bulk, weaker sp. def.',              bestFor: [] },
  { name: 'Timid',   up: 'Speed',       down: 'Attack',      likes: 'Sweet', hates: 'Spicy', desc: 'Best for special speedsters.',                bestFor: [{ id: 6, name: 'Charizard' }, { id: 282, name: 'Gardevoir' }] },
  { name: 'Hasty',   up: 'Speed',       down: 'Defense',     likes: 'Sweet', hates: 'Sour',  desc: 'Fast mixed attacker.',                        bestFor: [{ id: 392, name: 'Infernape' }] },
  { name: 'Serious', up: null,          down: null,          likes: null,    hates: null,    desc: 'No stat change.',                             bestFor: [] },
  { name: 'Jolly',   up: 'Speed',       down: 'Sp. Attack',  likes: 'Sweet', hates: 'Dry',   desc: 'Best physical speedster.',                    bestFor: [{ id: 445, name: 'Garchomp' }, { id: 149, name: 'Dragonite' }] },
  { name: 'Naive',   up: 'Speed',       down: 'Sp. Defense', likes: 'Sweet', hates: 'Bitter',desc: 'Fast mixed, lower sp. def.',                  bestFor: [{ id: 6, name: 'Charizard' }] },
  { name: 'Modest',  up: 'Sp. Attack',  down: 'Attack',      likes: 'Dry',   hates: 'Spicy', desc: 'Best pure special attacker.',                 bestFor: [{ id: 135, name: 'Jolteon' }, { id: 121, name: 'Starmie' }] },
  { name: 'Mild',    up: 'Sp. Attack',  down: 'Defense',     likes: 'Dry',   hates: 'Sour',  desc: 'Mixed special, less physical bulk.',          bestFor: [{ id: 149, name: 'Dragonite' }] },
  { name: 'Quiet',   up: 'Sp. Attack',  down: 'Speed',       likes: 'Dry',   hates: 'Sweet', desc: 'Trick Room special nuke.',                    bestFor: [{ id: 483, name: 'Dialga' }] },
  { name: 'Bashful', up: null,          down: null,          likes: null,    hates: null,    desc: 'No stat change.',                             bestFor: [] },
  { name: 'Rash',    up: 'Sp. Attack',  down: 'Sp. Defense', likes: 'Dry',   hates: 'Bitter',desc: 'Special glass cannon.',                       bestFor: [{ id: 196, name: 'Espeon' }] },
  { name: 'Calm',    up: 'Sp. Defense', down: 'Attack',      likes: 'Bitter',hates: 'Spicy', desc: 'Best special wall.',                          bestFor: [{ id: 242, name: 'Blissey' }, { id: 245, name: 'Suicune' }] },
  { name: 'Gentle',  up: 'Sp. Defense', down: 'Defense',     likes: 'Bitter',hates: 'Sour',  desc: 'Sp. bulk, weaker physical.',                  bestFor: [{ id: 202, name: 'Wobbuffet' }] },
  { name: 'Sassy',   up: 'Sp. Defense', down: 'Speed',       likes: 'Bitter',hates: 'Sweet', desc: 'Trick Room sp. wall.',                        bestFor: [] },
  { name: 'Careful', up: 'Sp. Defense', down: 'Sp. Attack',  likes: 'Bitter',hates: 'Dry',   desc: 'Top special wall, less sp. atk.',             bestFor: [{ id: 143, name: 'Snorlax' }] },
  { name: 'Quirky',  up: null,          down: null,          likes: null,    hates: null,    desc: 'No stat change.',                             bestFor: [] },
];

const stats = ['Attack', 'Defense', 'Speed', 'Sp. Attack', 'Sp. Defense'];
const neutral = ['Hardy', 'Docile', 'Serious', 'Bashful', 'Quirky'];
const modes = [{ value: 'cards', label: 'Cards', icon: LayoutGrid }, { value: 'matrix', label: 'Matrix', icon: Table2 }] as const;

function NatureCard({ nature }: { nature: NatureItem }) {
  return <article className={styles.card} aria-label={catalogDisplayName(nature.name, 'nature')}>
    <h2>{catalogDisplayName(nature.name, 'nature')}</h2>
    {nature.up && nature.down ? <>
      <dl className={styles.modifiers}>
        <div data-direction="up"><dt>{nature.up}</dt><dd>+10%</dd></div>
        <div data-direction="down"><dt>{nature.down}</dt><dd>−10%</dd></div>
      </dl>
      <p>{nature.desc}</p>
      {nature.likes && nature.hates && <div className={ui.badges}><Label>Likes {nature.likes}</Label><Label>Dislikes {nature.hates}</Label></div>}
    </> : <p><Label>Neutral</Label> {nature.desc}</p>}
    {nature.bestFor.length > 0 && <div className={styles.picks}>
      <small>Popular on</small>
      <ul>{nature.bestFor.map(pokemon => <li key={pokemon.id}>
        <Sprite src={`/images/pokemon/normal/${pokemon.name.toLowerCase()}.webp`} />{pokemonDisplayName(pokemon.name)}
      </li>)}</ul>
    </div>}
  </article>;
}

function NatureMatrix({ matches }: { matches: Set<string> }) {
  return <div className={ui.tableRegion} role="region" aria-label="Nature stat matrix" tabIndex={0}>
    <table className={`${ui.table} ${styles.matrix}`}>
      <caption>Boosted stat (+10%) ↓ · Reduced stat (−10%) →. Diagonal natures are neutral.</caption>
      <thead><tr><th scope="col">Boosted stat</th>{stats.map(stat => <th scope="col" key={stat}>{stat}</th>)}</tr></thead>
      <tbody>{stats.map((up, row) => <tr key={up}><th scope="row">{up}</th>
        {stats.map((down, col) => {
          const name = row === col ? neutral[row] : NATURES.find(nature => nature.up === up && nature.down === down)?.name;
          return <td key={down} data-neutral={row === col} data-matches={!!name && matches.has(name)}>
            {name ? catalogDisplayName(name, 'nature') : '—'}{name && !matches.has(name) && <small>Outside filters</small>}
          </td>;
        })}
      </tr>)}</tbody>
    </table>
  </div>;
}

export default function NatureDex() {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');
  const [mode, setMode] = useState<'cards' | 'matrix'>('cards');
  const term = search.trim().toLowerCase();
  const filtered = NATURES.filter(nature =>
    [nature.name, nature.up, nature.down].some(value => value?.toLowerCase().includes(term))
      && (!filter || (filter === 'neutral' ? !nature.up : nature.up === filter)),
  );

  return <EncyclopediaPage accent="nature">
    <EncyclopediaHero eyebrow="Stat preferences" title="Nature Dex" description="Compare stat modifiers, flavor preferences and existing Pokémon recommendations." count={NATURES.length} unit="natures" icon={Flower2} />
    <div className={ui.toolbar} role="search" aria-label="Nature filters">
      <SearchInput label="Search natures" value={search} onChange={setSearch} />
      <FilterSelect label="Boosted stat" value={filter} onChange={setFilter}>
        <option value="">All stats</option>{stats.map(stat => <option value={stat} key={stat}>{stat}</option>)}<option value="neutral">Neutral</option>
      </FilterSelect>
      <ViewToggle value={mode} onChange={setMode} options={modes} />
    </div>
    <Results total={filtered.length} unit="matching natures" />
    <ResultTransition identity={`${mode}:${filter}`}>
      {mode === 'matrix' ? <NatureMatrix matches={new Set(filtered.map(nature => nature.name))} />
        : <CatalogState empty={!filtered.length} noun="natures"><div className={ui.grid}>{filtered.map(nature => <NatureCard key={nature.name} nature={nature} />)}</div></CatalogState>}
    </ResultTransition>
  </EncyclopediaPage>;
}
