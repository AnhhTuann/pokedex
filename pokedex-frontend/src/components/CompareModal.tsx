import { pokemonDisplayName } from '../lib/displayName';
import { gql, useQuery } from '@apollo/client';
import { ArrowLeftRight, ImageOff, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import {
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip,
} from 'recharts';
import type { TooltipContentProps, TooltipValueType } from 'recharts';
import { PokemonDetailDialog } from '../features/pokemon-detail/PokemonDetailDialog';
import { detailName } from '../features/pokemon-detail/detailData';
import type { DetailPokemon } from '../features/pokemon-detail/detailData';
import { assetUrl } from '../lib/apiConfig';
import { useTeamStore } from '../lib/teamStore';
import { formatSpeciesId, getTypeBadgeColor, getTypeBadgeStyle } from '../lib/utils';
import { calculateDamageTaken } from '../utils/typeMatchups';
import { comparePokemonStats } from './comparePokemonStats';
import { Dialog } from './common/Dialog';
import styles from '../styles/components/CompareModal.module.scss';

const GET_COMPARISON_PROFILE = gql`
  query GetPokemonComparisonProfile($id: Int!) {
    pokemon(id: $id) {
      id
      name
      speciesId
      image
      shinyImage
      types
      height
      weight
      abilities
      stats { name value }
    }
  }
`;

type Side = 'a' | 'b';
type ComparisonPokemon = Pick<DetailPokemon, 'id' | 'name' | 'speciesId' | 'image' | 'shinyImage' | 'types' | 'height' | 'weight' | 'abilities' | 'stats'>;
type StatRow = ReturnType<typeof comparePokemonStats>['rows'][number];
interface CompareModalProps { ids: number[]; onClose: () => void }

function formLabel(pokemon: ComparisonPokemon) {
  const name = pokemon.name.toLowerCase();
  if (/(^mega\b|-mega(?:-|$))/.test(name)) return 'Mega';
  if (/gigantamax|-gmax$/.test(name)) return 'Gigantamax';
  if (/^(alolan|galarian|hisuian|paldean)\b|-(alola|galar|hisui|paldea)(-|$)/.test(name)) return 'Regional form';
  if (pokemon.speciesId && pokemon.speciesId !== pokemon.id) return 'Alternate form';
}

function Profile({ pokemon, side, total, shiny, onOpen }: {
  pokemon: ComparisonPokemon;
  side: Side;
  total: number | null;
  shiny: boolean;
  onOpen: () => void;
}) {
  const reduced = useReducedMotion();
  const [failedSources, setFailedSources] = useState<string[]>([]);
  const name = pokemonDisplayName(pokemon.name);
  const form = formLabel(pokemon);
  const src = [shiny ? assetUrl(pokemon.shinyImage) : '', assetUrl(pokemon.image)]
    .find(url => url && !failedSources.includes(url));

  return (
    <article className={styles.profile} data-side={side} aria-label={name} style={{
      '--art-primary': getTypeBadgeColor(pokemon.types[0]),
      '--art-secondary': getTypeBadgeColor(pokemon.types[1] ?? pokemon.types[0]),
    } as CSSProperties}>
      <div className={styles.profileHeader}>
        <span className={styles.sideTag}>{side.toUpperCase()}</span>
        <span aria-label={`National Pokédex ${pokemon.speciesId || pokemon.id}`}>{formatSpeciesId(pokemon.speciesId || pokemon.id)}</span>
      </div>
      <button type="button" className={styles.artworkButton} aria-label={`View details for ${name}`} title={`View details for ${name}`} onClick={onOpen}>
        <motion.span key={src} className={styles.artwork}
          initial={reduced ? false : { opacity: 0, scale: .93 }}
          animate={{ opacity: 1, scale: 1 }} transition={{ duration: reduced ? 0 : .28 }}>
          {src ? <motion.img src={src} alt="" width={176} height={176} onError={() => setFailedSources(urls => [...urls, src])}
            animate={reduced ? undefined : { y: [0, -4, 0] }}
            transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut', delay: side === 'a' ? 0 : .4 }} />
            : <ImageOff size={30} aria-hidden="true" />}
        </motion.span>
      </button>
      <h2 className={styles.pokemonName}>{name}</h2>
      <div className={styles.badges}>
        {pokemon.types.map(type => <span key={type} className={styles.typeBadge} style={getTypeBadgeStyle(type)}>{type}</span>)}
        {form && <span className={styles.formBadge}>{form}</span>}
      </div>
      <div className={styles.profileTotal}><span>BST</span> <strong>{total ?? '—'}</strong></div>
    </article>
  );
}

function Difference({ a, b }: { a: number | null; b: number | null }) {
  if (a === null || b === null) return <span className={styles.delta}>—</span>;
  if (a === b) return <span className={styles.delta}>Equal</span>;
  const side = a > b ? 'a' : 'b';
  return <span className={styles.delta} data-side={side}>{side.toUpperCase()} +{Math.abs(a - b)}</span>;
}

function StatBar({ side, value, max, higher }: { side: Side; value: number | null; max: number; higher: boolean }) {
  const reduced = useReducedMotion();
  return (
    <div className={styles.statValue} data-side={side} data-higher={higher}>
      <span>{value ?? '—'}</span>
      <div className={styles.barTrack} aria-hidden="true">
        <motion.div className={styles.barFill} initial={reduced ? false : { scaleX: 0 }}
          animate={{ scaleX: (value ?? 0) / max }} transition={{ duration: reduced ? 0 : .42, ease: 'easeOut' }} />
      </div>
    </div>
  );
}

function RadarTooltip({ active, payload }: TooltipContentProps<TooltipValueType, string | number>) {
  const row = payload[0]?.payload as StatRow | undefined;
  if (!active || !row) return null;
  return (
    <div className={styles.tooltip} role="status" aria-live="polite">
      <strong>{row.label}</strong>
      {payload.map(entry => <span key={String(entry.dataKey)} data-side={entry.dataKey}>{entry.name}: {entry.value ?? '—'}</span>)}
    </div>
  );
}

function StatRadar({ names, rows, max }: { names: [string, string]; rows: StatRow[]; max: number }) {
  const reduced = useReducedMotion();
  const completeA = rows.every(row => row.a !== null);
  const completeB = rows.every(row => row.b !== null);
  return (
    <section className={styles.panel} aria-label="Stat radar">
      <div className={styles.panelHeading}><h2>Stat radar</h2><span>0–{max}</span></div>
      <div className={styles.chart}>
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart data={rows} outerRadius="72%" startAngle={90} endAngle={-270}
            title="Pokémon base stat radar" accessibilityLayer>
            <PolarGrid stroke="var(--chart-grid)" strokeOpacity={.7} />
            <PolarAngleAxis dataKey="axis" tick={{ fill: 'var(--chart-axis)', fontSize: 12 }} tickSize={5} />
            <PolarRadiusAxis domain={[0, max]} ticks={[0, Math.floor(max / 3), Math.floor(max * 2 / 3), max]}
              tick={false} axisLine={false} />
            {completeA && <Radar name={names[0]} dataKey="a" stroke="var(--chart-series-one)" strokeWidth={2}
              fill="var(--chart-series-one)" fillOpacity={.17} isAnimationActive={!reduced} animationDuration={440} />}
            {completeB && <Radar name={names[1]} dataKey="b" stroke="var(--chart-series-two)" strokeWidth={2} strokeDasharray="5 3"
              fill="var(--chart-series-two)" fillOpacity={.17} isAnimationActive={!reduced} animationDuration={440} />}
            <Tooltip content={RadarTooltip} isAnimationActive={!reduced} />
          </RadarChart>
        </ResponsiveContainer>
      </div>
      {(!completeA || !completeB) && <p className={styles.chartNote}>Incomplete stat profiles are omitted from the radar.</p>}
      <ul className={styles.legend} aria-label="Radar legend">
        {names.map((name, index) => <li key={index} data-side={index ? 'b' : 'a'}>
          <span className={styles.legendLine} aria-hidden="true" />{index ? 'B' : 'A'} · {name}
        </li>)}
      </ul>
    </section>
  );
}

function ComparisonFacts({ a, b }: { a: ComparisonPokemon; b: ComparisonPokemon }) {
  const matchups = (pokemon: ComparisonPokemon) => pokemon.types[0] ? calculateDamageTaken(pokemon.types[0], pokemon.types[1] ?? null) : null;
  const left = matchups(a);
  const right = matchups(b);
  const matrix = (chart: ReturnType<typeof matchups>, kind: 'weak' | 'resist' | 'immune') => {
    if (!chart) return '—';
    const groups = kind === 'weak' ? [[4, chart.x4], [2, chart.x2]] as const
      : kind === 'resist' ? [[.5, chart.x05], [.25, chart.x025]] as const : [[0, chart.x0]] as const;
    return groups.some(([, types]) => types.length)
      ? <div className={styles.factBadges}>{groups.flatMap(([multiplier, types]) => types.map(type => (
        <span key={type} className={styles.typeBadge} style={getTypeBadgeStyle(type)}>{type} ×{multiplier}</span>
      )))}</div> : 'None';
  };
  const facts: { label: string; a: ReactNode; b: ReactNode }[] = [];
  if (a.height != null || b.height != null) facts.push({ label: 'Height', a: a.height == null ? '—' : `${(a.height / 10).toFixed(1)} m`, b: b.height == null ? '—' : `${(b.height / 10).toFixed(1)} m` });
  if (a.weight != null || b.weight != null) facts.push({ label: 'Weight', a: a.weight == null ? '—' : `${(a.weight / 10).toFixed(1)} kg`, b: b.weight == null ? '—' : `${(b.weight / 10).toFixed(1)} kg` });
  if (a.abilities?.length || b.abilities?.length) facts.push({ label: 'Abilities', a: a.abilities?.map(detailName).join(', ') || '—', b: b.abilities?.map(detailName).join(', ') || '—' });
  if (left || right) {
    for (const [label, key] of [['Weaknesses', 'weak'], ['Resistances', 'resist'], ['Immunities', 'immune']] as const) {
      facts.push({ label, a: matrix(left, key), b: matrix(right, key) });
    }
  }
  if (!facts.length) return null;

  return (
    <section className={styles.panel}>
      <h2>Traits and matchups</h2>
      <table className={styles.factsTable}>
        <thead><tr><th scope="col" data-side="a">{pokemonDisplayName(a.name)}</th><th scope="col">Trait</th><th scope="col" data-side="b">{pokemonDisplayName(b.name)}</th></tr></thead>
        <tbody>{facts.map(row => <tr key={row.label}><td>{row.a}</td><th scope="row">{row.label}</th><td>{row.b}</td></tr>)}</tbody>
      </table>
    </section>
  );
}

function Comparison({ first, second, loading, error, onClose }: {
  first?: ComparisonPokemon | null;
  second?: ComparisonPokemon | null;
  loading: boolean;
  error: boolean;
  onClose: () => void;
}) {
  const reduced = useReducedMotion();
  const shiny = useTeamStore(state => state.isShinyMode);
  const [swapped, setSwapped] = useState(false);
  const [detailId, setDetailId] = useState<number | null>(null);
  const [a, b] = swapped ? [second, first] : [first, second];
  const { rows, max, totalA, totalB } = comparePokemonStats(a?.stats ?? [], b?.stats ?? []);
  const names: [string, string] = [a ? pokemonDisplayName(a.name) : 'Pokémon A', b ? pokemonDisplayName(b.name) : 'Pokémon B'];

  return (
    <>
      <Dialog placement="viewport" label="Compare Pokémon" onClose={onClose}>
        <div className={styles.overlay} onClick={onClose}>
          <motion.div className={styles.modalCard} initial={reduced ? false : { opacity: 0, y: 10, scale: .98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : .22 }}
            onClick={event => event.stopPropagation()}>
            <header className={styles.header}>
              <h1>Compare Pokémon</h1>
              <div className={styles.actions}>
                <button type="button" aria-label="Swap Pokémon" title="Swap Pokémon" disabled={!a || !b}
                  onClick={() => setSwapped(value => !value)} className={styles.actionButton}>
                  <ArrowLeftRight size={17} aria-hidden="true" /> <span>Swap</span>
                </button>
                <button type="button" aria-label="Close comparison" onClick={onClose} className={styles.actionButton} data-dialog-focus>
                  <X size={21} aria-hidden="true" />
                </button>
              </div>
            </header>
            {a && b ? (
              <div className={styles.body} role="region" aria-label="Comparison results" tabIndex={0}>
                <div className={styles.faceoff}>
                  <Profile key={a.id} pokemon={a} side="a" shiny={shiny} total={totalA} onOpen={() => setDetailId(a.id)} />
                  <span className={styles.versus} aria-hidden="true">VS</span>
                  <Profile key={b.id} pokemon={b} side="b" shiny={shiny} total={totalB} onOpen={() => setDetailId(b.id)} />
                </div>
                <div className={styles.analysisGrid}>
                  <section className={styles.panel}>
                    <div className={styles.panelHeading}><h2>Base stats</h2><span>Shared scale · {max}</span></div>
                    <table className={styles.statsTable} aria-label="Mirrored base stats">
                      <thead><tr>
                        <th scope="col" data-side="a">A · {names[0]}</th>
                        <th scope="col">Stat</th>
                        <th scope="col" data-side="b">B · {names[1]}</th>
                      </tr></thead>
                      <tbody>{rows.map(row => <tr key={row.key}>
                        <td><StatBar side="a" value={row.a} max={max} higher={row.a !== null && row.b !== null && row.a > row.b} /></td>
                        <th scope="row">{row.label}<Difference a={row.a} b={row.b} /></th>
                        <td><StatBar side="b" value={row.b} max={max} higher={row.a !== null && row.b !== null && row.b > row.a} /></td>
                      </tr>)}</tbody>
                      <tfoot><tr><td>{totalA ?? '—'}</td><th scope="row">Total BST<Difference a={totalA} b={totalB} /></th><td>{totalB ?? '—'}</td></tr></tfoot>
                    </table>
                  </section>
                  <StatRadar names={names} rows={rows} max={max} />
                </div>
                <ComparisonFacts a={a} b={b} />
              </div>
            ) : <div className={styles.message} role={error ? 'alert' : 'status'}>
              {loading ? 'Loading Pokémon comparison…' : 'Could not load both Pokémon.'}
            </div>}
          </motion.div>
        </div>
      </Dialog>
      <PokemonDetailDialog id={detailId} onClose={() => setDetailId(null)} onSelect={setDetailId} />
    </>
  );
}

export default function CompareModal({ ids, onClose }: CompareModalProps) {
  const first = useQuery<{ pokemon: ComparisonPokemon | null }>(GET_COMPARISON_PROFILE, { variables: { id: ids[0] }, skip: !ids[0] });
  const second = useQuery<{ pokemon: ComparisonPokemon | null }>(GET_COMPARISON_PROFILE, { variables: { id: ids[1] }, skip: !ids[1] });

  return <AnimatePresence>
    {ids.length >= 2 && <Comparison key={`${ids[0]}:${ids[1]}`} onClose={onClose} first={first.data?.pokemon}
      second={second.data?.pokemon} loading={first.loading || second.loading} error={!!(first.error || second.error)} />}
  </AnimatePresence>;
}
