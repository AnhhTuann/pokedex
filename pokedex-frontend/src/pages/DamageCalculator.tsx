import { assetUrl } from '../lib/apiConfig';
import React, { useState, useEffect, useMemo, useCallback, useId, useRef } from 'react';
import { gql, useQuery, useApolloClient } from '@apollo/client';
import { motion, useReducedMotion } from 'motion/react';
import { CloudSun, Copy, Shield, Sparkles, Swords } from 'lucide-react';
import { Button } from '../components/common/Button';
import { EncyclopediaHero, EncyclopediaPage, FilterSelect, Label, TypeBadge, encyclopediaStyles as ui } from '../features/encyclopedia/Encyclopedia';
import { pokemonDisplayName, pokemonSearchTerm } from '../lib/displayName';
import { historicalVersions, type HistoricalVersion } from '../utils/historicalVersions';
import { catalogDisplayName } from '../lib/displayName';
import { detailName } from '../features/pokemon-detail/detailData';
import { TrainerArt } from '../features/trainer-tools/TrainerTools';
import { useDebounce } from '../hooks/useDebounce';
import { useTeamStore } from '../lib/teamStore';
import { calculateDamage, calculateActualHP, calculateActualOtherStat, getDefenseStat, getNatureModifier } from '../utils/damageCalc';
import type { CalculatorPokemon, CalculatorMove, DamageResult, FieldState } from '../utils/damageCalc';
import styles from '../styles/pages/DamageCalculator.module.scss';

// GraphQL queries
const SEARCH_POKEMON_QUERY = gql`
  query SearchPokemonForCalc($search: String) {
    pokemonList(limit: 100, search: $search) {
      results { id name types image }
    }
  }
`;

const GET_POKEMON_CALC_DETAILS = gql`
  query GetPokemonCalcDetails($id: Int!) {
    pokemon(id: $id) {
      id name types image shinyImage abilities
      stats { name value }
      moves { name type power accuracy damageClass }
    }
  }
`;

const HISTORICAL_ATTACKS = gql`
  query HistoricalCalculatorAttacks($id: Int!, $version: String!) {
    pokemonLearnset(id: $id, version: $version) {
      name learnMethod versionProperties { type power damageClass }
    }
    teamGameEvidence(id: $id, version: $version) { moves abilities { name } }
  }
`;

const HISTORICAL_DEFENDER = gql`
  query HistoricalCalculatorDefender($id: Int!, $version: String!) {
    teamGameEvidence(id: $id, version: $version) { moves abilities { name } }
  }
`;

type HistoricalEvidence = {
  teamGameEvidence: { moves: string[]; abilities: { name: string }[] };
  pokemonLearnset?: { name: string; versionProperties: Omit<CalculatorMove, 'name'> | null }[] | null;
};

const NATURES = [
  'Hardy', 'Lonely', 'Brave', 'Adamant', 'Naughty',
  'Bold', 'Docile', 'Relaxed', 'Impish', 'Lax',
  'Timid', 'Hasty', 'Serious', 'Jolly', 'Naive',
  'Modest', 'Mild', 'Quiet', 'Bashful', 'Rash',
  'Calm', 'Gentle', 'Sassy', 'Careful', 'Quirky'
];

const ITEMS = [
  'None', 'Leftovers', 'Life Orb', 'Choice Band', 'Choice Specs', 'Choice Scarf',
  'Assault Vest', 'Eviolite', 'Light Ball', 'Thick Club', 'Expert Belt', 'Focus Sash'
];

const STATUSES = ['Healthy', 'Burned', 'Paralyzed'];

const STAT_LABELS: Record<string, string> = {
  hp: 'HP',
  attack: 'Atk',
  defense: 'Def',
  'special-attack': 'SpA',
  'special-defense': 'SpD',
  speed: 'Spe'
};



type BattlePokemon = {
  id: number; name: string; types: string[]; image: string; shinyImage?: string; abilities?: string[];
  stats: { name: string; value: number }[]; moves?: CalculatorMove[]; baseStatsMap: Record<string, number>;
};
type SearchPokemon = Pick<BattlePokemon, 'id' | 'name' | 'types' | 'image'>;
type RequestState = 'loading' | 'ready' | 'error';

interface AutoSuggestProps {
  label: string;
  value: BattlePokemon | null;
  options: SearchPokemon[];
  loading: boolean;
  error: boolean;
  onSearchChange: (query: string) => void;
  onSelect: (item: SearchPokemon) => void;
  placeholder: string;
}

function AutoSuggest({ label, value, options, loading, error, onSearchChange, onSelect, placeholder }: AutoSuggestProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchVal, setSearchVal] = useState(value ? pokemonDisplayName(value.name) : '');
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputId = useId();
  const listId = `${inputId}-options`;

  useEffect(() => {
    setSearchVal(value ? pokemonDisplayName(value.name) : '');
  }, [value]);

  useEffect(() => {
    setActiveIndex(-1);
  }, [options]);

  const choose = (item: SearchPokemon) => {
    onSelect(item);
    setSearchVal(pokemonDisplayName(item.name));
    setIsOpen(false);
    setActiveIndex(-1);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      setIsOpen(false);
      setActiveIndex(-1);
      return;
    }
    if (!isOpen || options.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((current) => (current + 1) % options.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((current) => (current <= 0 ? options.length - 1 : current - 1));
    } else if (event.key === 'Enter' && activeIndex >= 0) {
      event.preventDefault();
      choose(options[activeIndex]);
    }
  };

  return (
    <div className={styles.suggestWrapper}>
      <label className={styles.suggestLabel} htmlFor={inputId}>{label}</label>
      <input
        id={inputId}
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={isOpen && options.length > 0}
        aria-controls={isOpen && options.length ? listId : undefined}
        aria-activedescendant={activeIndex >= 0 ? `${inputId}-option-${activeIndex}` : undefined}
        className={styles.suggestInput}
        value={searchVal}
        placeholder={placeholder}
        onChange={e => {
          setSearchVal(e.target.value);
          onSearchChange(e.target.value);
          setIsOpen(true);
          setActiveIndex(-1);
        }}
        onFocus={() => setIsOpen(true)}
        onBlur={() => { setIsOpen(false); setActiveIndex(-1); setSearchVal(value ? pokemonDisplayName(value.name) : ''); }}
        onKeyDown={handleKeyDown}
      />
      {isOpen && (error || loading || !options.length) && <p className={styles.suggestState} role={error ? 'alert' : 'status'}>
        {error ? 'Could not load Pokémon.' : loading ? 'Searching Pokémon…' : 'No Pokémon match this search.'}
      </p>}
      {isOpen && options.length > 0 && (
        <ul className={styles.suggestDropdown} id={listId} role="listbox">
          {options.map((opt, index) => (
            <li
              key={opt.id}
              id={`${inputId}-option-${index}`}
              role="option"
              aria-selected={activeIndex === index}
              className={`${styles.suggestItem} ${activeIndex === index ? styles.suggestItemActive || '' : ''}`}
              onMouseDown={event => event.preventDefault()}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => choose(opt)}
            >
              <img src={assetUrl(opt.image)} className={styles.suggestAvatar} alt="" />
              <span>{pokemonDisplayName(opt.name)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ==========================================
   SUB-COMPONENT: StatRow
   ========================================== */
interface StatRowProps {
  statKey: string;
  label: string;
  base: number;
  ev: number;
  iv: number;
  level: number;
  nature: string;
  onEvChangeCommitted: (stat: string, val: number) => void;
  onIvChange: (stat: string, val: number) => void;
  color: string;
  remainingEvs: number;
}

const StatRowComponent: React.FC<StatRowProps> = ({
  statKey, label, base, ev, iv, level, nature, onEvChangeCommitted, onIvChange, color, remainingEvs
}) => {
  const [localEv, setLocalEv] = useState<number>(ev);

  useEffect(() => { setLocalEv(ev); }, [ev]);

  const handleLocalEvChange = (val: number) => {
    const maxAllowed = remainingEvs + ev;
    const cappedVal = Math.max(0, Math.min(val, Math.min(252, maxAllowed)));
    setLocalEv(cappedVal);
  };

  const commitEvChange = (val: number) => {
    const maxAllowed = remainingEvs + ev;
    const cappedVal = Math.max(0, Math.min(val, Math.min(252, maxAllowed)));
    onEvChangeCommitted(statKey, cappedVal);
  };

  const natureMod = statKey === 'hp' ? 1.0 : getNatureModifier(nature, statKey);
  const finalStat = statKey === 'hp'
    ? calculateActualHP(base, iv, localEv, level)
    : calculateActualOtherStat(base, iv, localEv, level, natureMod);

  let natureIndicator = '';
  let natureColor = 'var(--text-primary)';
  if (statKey !== 'hp') {
    if (natureMod === 1.1) {
      natureIndicator = ' ▲';
      natureColor = 'var(--status-error)';
    } else if (natureMod === 0.9) {
      natureIndicator = ' ▼';
      natureColor = 'var(--status-info)';
    }
  }

  return (
    <div className={styles.statRow}>
      <span className={styles.statName} style={{ color: natureColor }}>
        {label}<span style={{ fontSize: '0.65rem' }}>{natureIndicator}</span>
      </span>

      <span className={styles.statBase}>{base}</span>

      <div className={styles.statEvInput}>
        <input
          type="number"
          aria-label={`${label} EV`} min={0} max={252}
          value={localEv}
          onChange={e => {
            const val = parseInt(e.target.value) || 0;
            handleLocalEvChange(val);
            commitEvChange(val);
          }}
          onBlur={() => commitEvChange(localEv)}
        />
      </div>

      <div className={styles.sliderWrapper}>
        <input
          type="range"
          aria-label={`${label} EV slider`}
          min={0}
          max={252}
          step={4}
          value={localEv}
          onChange={e => {
            const val = parseInt(e.target.value) || 0;
            handleLocalEvChange(val);
            commitEvChange(val);
          }}
          className={styles.nativeSlider}
          style={{ '--slider-color': color } as React.CSSProperties}
        />
      </div>

      <div className={styles.statIvInput}>
        <input
          type="number"
          aria-label={`${label} IV`} min={0} max={31}
          value={iv}
          onChange={e => onIvChange(statKey, parseInt(e.target.value) || 0)}
        />
      </div>

      <span className={styles.statActual} style={{ color: natureColor }}>
        {finalStat}
      </span>
    </div>
  );
};
const StatRow = React.memo(StatRowComponent);

/* ==========================================
   SUB-COMPONENT: PokemonConfigCard
   ========================================== */
interface ConfigurationProps {
  side: 'atk' | 'def';
  options: SearchPokemon[];
  searchLoading: boolean;
  searchError: boolean;
  onSearch: (value: string) => void;
  onSelect: (id: number) => void;
  pokemon: BattlePokemon | null;
  request: RequestState;
  retry: () => void;
  level: number; setLevel: (value: number) => void;
  nature: string; setNature: (value: string) => void;
  status: string; setStatus: (value: string) => void;
  item: string; setItem: (value: string) => void;
  ability: string; setAbility: (value: string) => void;
  evs: Record<string, number>; setEv: (stat: string, value: number) => void;
  ivs: Record<string, number>; setIv: (stat: string, value: number) => void;
  itemOptions?: readonly string[];
  move?: CalculatorMove | null;
  setMove?: (move: CalculatorMove | null) => void;
}

function PokemonConfiguration(props: ConfigurationProps) {
  const { side, options, onSelect, pokemon, level, nature, evs, ivs } = props;
  const role = side === 'atk' ? 'Attacker' : 'Defender';
  const id = useId();
  const reduced = useReducedMotion();
  const [advanced, setAdvanced] = useState(false);
  const remaining = 508 - Object.values(evs).reduce((sum, item) => sum + item, 0);
  const availableMoves = (pokemon?.moves ?? []).filter((move, index, list) => list.findIndex(option => option.name === move.name) === index);

  return <section className={styles.panel} data-side={side} aria-label={`${role} configuration`}>
    <h2>{role} setup</h2>
    <AutoSuggest label={`Search ${role.toLowerCase()}`} placeholder="Pokémon name" value={pokemon} options={options}
      loading={props.searchLoading} error={props.searchError} onSearchChange={props.onSearch} onSelect={value => onSelect(value.id)} />
    {props.request === 'loading' && <p className={ui.muted} role="status">Loading {role.toLowerCase()} stats…</p>}
    {props.request === 'error' && <p role="alert" className={ui.muted}>Could not load {role.toLowerCase()} stats. <button type="button" onClick={props.retry}>Try again</button></p>}
    <div className={styles.configuration}>
      <label className={styles.level} htmlFor={id}>Level<input id={id} type="number" min={1} max={100} value={level}
        onChange={event => props.setLevel(Math.min(100, Math.max(1, parseInt(event.target.value) || 1)))} /></label>
      <FilterSelect label="Nature" value={nature} onChange={props.setNature}>
        {NATURES.map(value => <option key={value}>{value}</option>)}
      </FilterSelect>
      <FilterSelect label="Status" value={props.status} onChange={props.setStatus}>
        {STATUSES.map(value => <option key={value}>{value}</option>)}
      </FilterSelect>
      <FilterSelect label="Ability" value={props.ability} onChange={props.setAbility}>
        {!pokemon?.abilities?.length && <option value="">None</option>}
        {pokemon?.abilities?.map(value => <option key={value} value={value}>{detailName(value)}</option>)}
      </FilterSelect>
      <FilterSelect label="Held item" value={props.item} onChange={props.setItem}>
        {(props.itemOptions ?? ITEMS).map(value => <option key={value}>{value}</option>)}
      </FilterSelect>
    </div>
    {props.setMove && pokemon && <FilterSelect label="Attack move" value={props.move?.name ?? ''}
      onChange={value => props.setMove?.(availableMoves.find(move => move.name === value) ?? null)}>
      {!availableMoves.length && <option value="">No recorded moves</option>}
      {availableMoves.map(move => <option value={move.name} key={move.name}>{detailName(move.name)} · {move.power ?? '—'} BP · {detailName(move.damageClass)}</option>)}
    </FilterSelect>}
    {pokemon && <details className={styles.advanced} onToggle={event => setAdvanced(event.currentTarget.open)}>
      <summary>Advanced stats <span>{remaining} EV remaining</span></summary>
      {advanced && <motion.div className={styles.statTable} initial={reduced ? false : { opacity: 0, y: -3 }}
        animate={{ opacity: 1, y: 0 }} transition={{ duration: reduced ? 0 : .18 }}>
        <div className={styles.tableLabels} aria-hidden="true">
          {['Stat', 'Base', 'EV', 'EV slider', 'IV', 'Actual'].map(name => <span key={name}>{name}</span>)}
        </div>
        {Object.entries(STAT_LABELS).map(([stat, label]) => <StatRow key={stat} statKey={stat} label={label}
          base={pokemon.baseStatsMap[stat]} ev={evs[stat]} iv={ivs[stat]} level={level} nature={nature}
          remainingEvs={remaining} color={side === 'atk' ? 'var(--status-error)' : 'var(--accent-blue)'}
          onEvChangeCommitted={props.setEv} onIvChange={props.setIv} />)}
      </motion.div>}
    </details>}
  </section>;
}

function BattleProfile({ pokemon, level, side, shiny }: { pokemon: BattlePokemon | null; level: number; side: 'atk' | 'def'; shiny: boolean }) {
  const reduced = useReducedMotion();
  return <article className={styles.profile} data-side={side}>
    <div className={styles.profileMeta}><strong>{side === 'atk' ? 'Attacker' : 'Defender'}</strong><Label>Lv. {level}</Label></div>
    <motion.div key={pokemon?.id} className={styles.profileArt} initial={reduced ? false : { opacity: 0, scale: .96 }}
      animate={{ opacity: 1, scale: 1 }} transition={{ duration: reduced ? 0 : .25 }}>
      <TrainerArt image={pokemon?.image} shinyImage={shiny ? pokemon?.shinyImage : undefined} />
    </motion.div>
    <h2>{pokemon ? pokemonDisplayName(pokemon.name) : 'Select Pokémon'}</h2>
    {pokemon && <><div className={ui.badges}>{pokemon.types.map(type => <TypeBadge key={type} type={type} />)}</div>
      <span className={ui.muted}>Base stat total {Object.values(pokemon.baseStatsMap).reduce((total, stat) => total + stat, 0)}</span></>}
  </article>;
}

function knockoutSummary(result: DamageResult) {
  const knockouts = result.rolls.filter(roll => roll >= result.defHP).length;
  if (result.maxDamage === 0) return 'No damage';
  if (result.rolls.length && knockouts === result.rolls.length) return 'Guaranteed one-hit knockout';
  if (knockouts) return `${knockouts} of ${result.rolls.length} rolls knock out at full HP`;
  return 'Defender survives one hit at full HP';
}

function DamageOutcome({ result, move, output }: { result: DamageResult | null; move: CalculatorMove | null; output: string }) {
  const reduced = useReducedMotion();
  const [copyStatus, setCopyStatus] = useState<{ output: string; status: 'copied' | 'error' }>();
  const copy = copyStatus?.output === output ? copyStatus.status : 'idle';
  if (!result || !move) return <section className={styles.panel}><h2>Damage result</h2><p className={ui.muted}>Select two Pokémon and an attack move to calculate damage.</p></section>;
  if (result.unsupportedReason) return <section className={styles.panel}><h2>Damage result</h2><p className={ui.muted} role="status">{detailName(move.name)} · {result.unsupportedReason}</p></section>;
  const low = Math.max(0, result.defHP - result.maxDamage);
  const high = Math.max(0, result.defHP - result.minDamage);
  const lowRatio = low / result.defHP;
  const highRatio = high / result.defHP;

  return <section className={`${styles.panel} ${styles.outcome}`}>
    <div className={styles.outcomeHeader}><h2>Damage result</h2>{move.type && <TypeBadge type={move.type} />}</div>
    <motion.div className={styles.roll} role="status" key={`${move.name}:${result.minDamage}:${result.maxDamage}`}
      initial={reduced ? false : { opacity: .75 }} animate={{ opacity: 1 }} transition={{ duration: reduced ? 0 : .18 }}>
      <span>{detailName(move.name)}</span>
      <strong>{result.minPercent}% – {result.maxPercent}%</strong>
      <span>Damage Roll: {result.minDamage} – {result.maxDamage} HP {move.damageClass !== 'status' && move.power ? `· ${result.effectiveness}× effectiveness` : ''}</span>
    </motion.div>
    <div className={styles.healthHeading}><strong>Defender HP remaining</strong><span>{low}–{high} / {result.defHP} HP</span></div>
    <div className={styles.healthTrack} aria-hidden="true">
      <motion.span className={styles.healthPossible} initial={false} animate={{ scaleX: highRatio }} transition={{ duration: reduced ? 0 : .24 }} />
      <motion.span className={styles.healthGuaranteed} initial={false} animate={{ scaleX: lowRatio }} transition={{ duration: reduced ? 0 : .24 }} />
    </div>
    <div className={styles.healthLegend}><span>Guaranteed remaining</span><span>Roll-dependent</span><span>Guaranteed damage</span></div>
    <p className={styles.knockout}>{knockoutSummary(result)}</p>
    {output && <div className={styles.exportRow}><code>{output}</code>
      <Button type="button" size="sm" variant="outline" onClick={async () => {
        try { await navigator.clipboard.writeText(output); setCopyStatus({ output, status: 'copied' }); } catch { setCopyStatus({ output, status: 'error' }); }
      }}><Copy size={14} aria-hidden="true" /> Copy Showdown</Button>
    </div>}
    {copy !== 'idle' && <p role={copy === 'error' ? 'alert' : 'status'} className={ui.muted}>{copy === 'error' ? 'Could not copy result.' : 'Result copied.'}</p>}
  </section>;
}

function useCombatant(initialId: number) {
  const client = useApolloClient();
  const token = useRef(0);
  const [id, setId] = useState(initialId);
  const [pokemon, setPokemon] = useState<BattlePokemon | null>(null);
  const [request, setRequest] = useState<RequestState>('loading');
  const [level, setLevel] = useState(50);
  const [nature, setNature] = useState('Adamant');
  const [item, setItem] = useState('None');
  const [ability, setAbility] = useState('');
  const [status, setStatus] = useState('Healthy');
  const [evs, setEvs] = useState<Record<string, number>>(() => Object.fromEntries(Object.keys(STAT_LABELS).map(stat => [stat, 0])));
  const [ivs, setIvs] = useState<Record<string, number>>(() => Object.fromEntries(Object.keys(STAT_LABELS).map(stat => [stat, 31])));
  const load = useCallback(async (pokemonId: number) => {
    const requestId = ++token.current;
    setId(pokemonId);
    setRequest('loading');
    try {
      const { data } = await client.query<{ pokemon: Omit<BattlePokemon, 'baseStatsMap'> | null }>({
        query: GET_POKEMON_CALC_DETAILS, variables: { id: pokemonId },
      });
      if (token.current !== requestId) return;
      const profile = data.pokemon;
      const baseStatsMap = Object.fromEntries((profile?.stats ?? []).map(stat => [stat.name, stat.value]));
      if (!profile || !Object.keys(STAT_LABELS).every(stat => Number.isFinite(baseStatsMap[stat]))) throw new Error('Incomplete base stats');
      setPokemon({ ...profile, baseStatsMap });
      setAbility(profile.abilities?.[0] ?? '');
      setRequest('ready');
    } catch {
      if (token.current === requestId) setRequest('error');
    }
  }, [client]);

  useEffect(() => {
    void load(initialId);
    return () => { token.current++; };
  }, [load, initialId]);

  const setEv = useCallback((stat: string, value: number) => setEvs(previous => {
    const other = Object.entries(previous).reduce((sum, [key, number]) => sum + (key === stat ? 0 : number), 0);
    return { ...previous, [stat]: Math.max(0, Math.min(value, 252, 508 - other)) };
  }), []);
  const setIv = useCallback((stat: string, value: number) => setIvs(previous => ({ ...previous, [stat]: Math.min(31, Math.max(0, value)) })), []);
  const model = useMemo<CalculatorPokemon | null>(() => pokemon && request === 'ready' ? {
    id: pokemon.id, name: pokemon.name, types: pokemon.types, level, nature, item, ability, status, evs, ivs, baseStats: pokemon.baseStatsMap,
  } : null, [pokemon, request, level, nature, item, ability, status, evs, ivs]);
  return { pokemon, request, level, setLevel, nature, setNature, item, setItem, ability, setAbility, status, setStatus, evs, setEv, ivs, setIv,
    onSelect: load, retry: () => void load(id), model };
}

export default function DamageCalculator() {
  const shiny = useTeamStore(state => state.isShinyMode);
  const attacker = useCombatant(1);
  const defender = useCombatant(9);
  const [attackerSearch, setAttackerSearch] = useState('');
  const [defenderSearch, setDefenderSearch] = useState('');
  const atkQuery = useDebounce(pokemonSearchTerm(attackerSearch), 180);
  const defQuery = useDebounce(pokemonSearchTerm(defenderSearch), 180);
  const attackOptions = useQuery<{ pokemonList: { results: SearchPokemon[] } }>(SEARCH_POKEMON_QUERY, { variables: { search: atkQuery } });
  const defenseOptions = useQuery<{ pokemonList: { results: SearchPokemon[] } }>(SEARCH_POKEMON_QUERY, { variables: { search: defQuery } });
  const [field, setField] = useState<FieldState>({ weather: 'None', terrain: 'None', reflect: false, lightScreen: false, critical: false });
  const [version, setVersion] = useState<HistoricalVersion | ''>('');
  const [historyEngine, setHistoryEngine] = useState<typeof import('../utils/historicalDamage')>();
  const [historyEngineError, setHistoryEngineError] = useState(false);
  const needsHistory = Boolean(version);
  useEffect(() => {
    if (!needsHistory || historyEngine) return;
    let active = true;
    setHistoryEngineError(false);
    void import('../utils/historicalDamage').then(
      engine => { if (active) setHistoryEngine(engine); },
      () => { if (active) setHistoryEngineError(true); },
    );
    return () => { active = false; };
  }, [needsHistory, historyEngine]);
  const [choice, setChoice] = useState<{ id: number; version: string; move: CalculatorMove | null }>();
  const attackHistory = useQuery<HistoricalEvidence>(HISTORICAL_ATTACKS, {
    variables: { id: attacker.pokemon?.id, version }, skip: !version || !attacker.pokemon,
  });
  const defenseHistory = useQuery<HistoricalEvidence>(HISTORICAL_DEFENDER, {
    variables: { id: defender.pokemon?.id, version }, skip: !version || !defender.pokemon,
  });
  const attacks = useMemo(() => {
    if (!version) return attacker.pokemon?.moves ?? [];
    const data = attackHistory.data;
    if (!data || !historyEngine) return [];
    const supported = new Set(data.teamGameEvidence.moves);
    return (data.pokemonLearnset ?? []).flatMap(({ name, versionProperties }) =>
      supported.has(name) && versionProperties?.type && versionProperties.damageClass ? [{ name, ...versionProperties }] : [])
      .filter(move => historyEngine.historicalMoveSupported(version, move));
  }, [version, attacker.pokemon, attackHistory.data, historyEngine]);
  const itemOptions = version && historyEngine ? ITEMS.filter(item => historyEngine.historicalItemSupported(version, item)) : ITEMS;
  const resolveCombatant = (side: typeof attacker, data?: HistoricalEvidence, moves?: CalculatorMove[]) => {
    if (!version || !side.pokemon || !side.model) return side;
    const profile = historyEngine?.historicalProfile(version, side.pokemon.name);
    const evidence = data?.teamGameEvidence;
    const abilities = [...new Set(evidence?.abilities.map(ability => ability.name) ?? [])];
    const ability = abilities.includes(side.ability) ? side.ability : abilities[0] ?? '';
    const item = itemOptions.includes(side.item) ? side.item : 'None';
    return {
      ...side, ability, item,
      pokemon: { ...side.pokemon, abilities, moves, ...(profile && {
        types: profile.types, baseStatsMap: profile.baseStats,
        stats: Object.entries(profile.baseStats).map(([name, value]) => ({ name, value })),
      }) },
      model: profile && ability && evidence?.moves.length ? { ...side.model, ...profile, ability, item } : null,
    };
  };
  const currentAttacker = resolveCombatant(attacker, attackHistory.data, attacks);
  const currentDefender = resolveCombatant(defender, defenseHistory.data);
  const move = choice && choice.id === attacker.pokemon?.id && choice.version === version
    ? attacks.find(candidate => candidate.name === choice.move?.name) ?? null
    : attacks.find(candidate => candidate.damageClass !== 'status' && (candidate.power ?? 0) > 1) ?? attacks[0] ?? null;
  const result = currentAttacker.model && currentDefender.model && move
    ? version ? historyEngine?.calculateHistoricalDamage(version, currentAttacker.model, currentDefender.model, move, field) ?? null
      : calculateDamage(currentAttacker.model, currentDefender.model, move, field)
    : null;
  const output = !version && result && move && attacker.model && defender.model ? (() => {
    const physical = move.damageClass === 'physical';
    const attackStat = physical ? 'attack' : 'special-attack';
    const mod = getNatureModifier(attacker.nature, attackStat);
    const defenseStat = getDefenseStat(move);
    return `${attacker.evs[attackStat]}${mod > 1 ? '+' : mod < 1 ? '-' : ''} ${physical ? 'Atk' : 'SpA'} ${attacker.item !== 'None' ? `${attacker.item} ` : ''}${pokemonDisplayName(attacker.model.name)} ${detailName(move.name)} vs. ${defender.evs.hp} HP / ${defender.evs[defenseStat]} ${defenseStat === 'defense' ? 'Def' : 'SpD'} ${pokemonDisplayName(defender.model.name)}${field.weather !== 'None' ? ` in ${field.weather}` : ''}${field.critical ? ' (critical hit)' : ''}: ${result.minDamage}-${result.maxDamage} (${result.minPercent}%-${result.maxPercent}%) -- ${knockoutSummary(result)}`;
  })() : '';

  return <EncyclopediaPage accent="battle">
    <EncyclopediaHero eyebrow="Battle simulator" title="Damage Calculator"
      description="Compare two Pokémon, tune their builds and inspect the full damage range." unit="" icon={Swords} />
    <div className={styles.faceoff}>
      <BattleProfile side="atk" pokemon={currentAttacker.pokemon} level={attacker.level} shiny={shiny} />
      <span className={styles.versus} aria-hidden="true">VS</span>
      <BattleProfile side="def" pokemon={currentDefender.pokemon} level={defender.level} shiny={shiny} />
    </div>
    <DamageOutcome result={result} move={move} output={output} />
    {version && !result && (historyEngine || historyEngineError) && !attackHistory.loading && !defenseHistory.loading && <p role="status" className={ui.muted}>
      {historyEngineError || attackHistory.error || defenseHistory.error ? 'Could not load version-specific battle data.' : 'No supported calculation for this selection. Choose Pokémon and a single-hit damaging move with data for this game.'}
    </p>}
    <section className={styles.panel}>
      <h2><CloudSun size={19} aria-hidden="true" /> Battle conditions</h2>
      <div className={styles.field}>
        <FilterSelect label="Battle game" value={version} onChange={value => setVersion(value as HistoricalVersion | '')}>
          <option value="">Modern estimate</option>
          {(Object.keys(historicalVersions) as HistoricalVersion[]).map(game =>
            <option value={game} key={game}>{catalogDisplayName(game, 'game')}</option>)}
        </FilterSelect>
        <FilterSelect label="Weather" value={field.weather} onChange={value => setField(prev => ({ ...prev, weather: value as FieldState['weather'] }))}>
          {['None', 'Rain', 'Sun', 'Sandstorm'].map(value => <option key={value}>{value}</option>)}
        </FilterSelect>
        {!version && <FilterSelect label="Terrain" value={field.terrain} onChange={value => setField(prev => ({ ...prev, terrain: value as FieldState['terrain'] }))}>
          {['None', 'Electric', 'Grassy', 'Misty', 'Psychic'].map(value => <option key={value}>{value}</option>)}
        </FilterSelect>}
        {([{ key:'reflect', label:'Reflect', Icon:Shield }, { key:'lightScreen', label:'Light Screen', Icon:Shield },
          { key:'critical', label:'Critical hit', Icon:Sparkles }] as const).map(({ key, label, Icon }) => <label key={key} className={styles.switch}>
          <input type="checkbox" checked={field[key]} onChange={event => setField(prev => ({ ...prev, [key]: event.target.checked }))} />
          <Icon size={15} aria-hidden="true" />{label}
        </label>)}
      </div>
      <p className={ui.muted}>{version ? 'Historical singles estimate using version-group move and ability evidence. Multi-hit, context-dependent power, battle transformations, and abilities requiring extra battle state are outside this scope.' : 'Fixed-power singles estimate using modern stats and types. Terrain, abilities, Eviolite, survival effects, variable-power and fixed-damage mechanics, and battle transformations are outside this model.'}</p>
    </section>
    <div className={styles.configGrid}>
      <PokemonConfiguration {...currentAttacker} itemOptions={itemOptions} side="atk" options={attackOptions.data?.pokemonList.results ?? []}
        searchLoading={attackOptions.loading} searchError={!!attackOptions.error} onSearch={setAttackerSearch} move={move}
        setMove={selected => attacker.pokemon && setChoice({ id: attacker.pokemon.id, version, move: selected })} />
      <PokemonConfiguration {...currentDefender} itemOptions={itemOptions} side="def" options={defenseOptions.data?.pokemonList.results ?? []}
        searchLoading={defenseOptions.loading} searchError={!!defenseOptions.error} onSearch={setDefenderSearch} />
    </div>
  </EncyclopediaPage>;
}
