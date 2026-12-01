import { Layers, Shield, Swords, X } from 'lucide-react';
import { useState } from 'react';
import { EncyclopediaHero, EncyclopediaPage, ResultTransition, TypeBadge, ViewToggle, encyclopediaStyles as ui } from '../features/encyclopedia/Encyclopedia';
import { typeIcons } from '../features/encyclopedia/typeIcons';
import { capitalizeSlug, getTypeBadgeStyle } from '../lib/utils';
import { TYPE_LIST, calculateDamageTaken, calculateDamageDealt, type MatchupResult } from '../utils/typeMatchups';
import styles from '../styles/pages/TypeDex.module.scss';

const views = [
  { value: 'both', label: 'Both' }, { value: 'attack', label: 'Attack' }, { value: 'defense', label: 'Defense' },
] as const;
const slots = [{ value: 'primary', label: 'Primary type' }, { value: 'secondary', label: 'Secondary type' }] as const;
const factors: Record<keyof MatchupResult, string> = { x4: '4×', x2: '2×', x1: '1×', x05: '0.5×', x025: '0.25×', x0: '0×' };

type DamageGroups = Omit<MatchupResult, 'x4' | 'x025'> & Partial<Pick<MatchupResult, 'x4' | 'x025'>>;
const groups: { attack: string; defense: string; keys: (keyof MatchupResult)[] }[] = [
  { attack: 'Super effective', defense: 'Weaknesses', keys: ['x4', 'x2'] },
  { attack: 'Not very effective', defense: 'Resistances', keys: ['x05', 'x025'] },
  { attack: 'No effect', defense: 'Immunities', keys: ['x0'] },
  { attack: 'Neutral', defense: 'Neutral', keys: ['x1'] },
];

function Matchups({ type, secondary, mode }: { type: string; secondary?: string; mode: 'attack' | 'defense' }) {
  const defense = mode === 'defense';
  const Icon = defense ? Shield : Swords;
  const data: DamageGroups = defense ? calculateDamageTaken(type, secondary ?? null) : calculateDamageDealt(type);

  return <section className={styles.panel}>
    <h2><Icon size={18} aria-hidden="true" />{defense ? 'Damage taken' : 'Damage dealt'}</h2>
    <div className={ui.badges}><TypeBadge type={type} />{secondary && <TypeBadge type={secondary} />}</div>
    {groups.map(group => {
      const matches = group.keys.flatMap(key => (data[key] ?? []).map(name => ({ name, key })));
      return <div className={styles.damageGroup} key={group[mode]}>
        <h3>{group[mode]}</h3>
        {matches.length ? <ul className={styles.chips}>{matches.map(({ name, key }) => <li key={name}><TypeBadge type={name}><b>{factors[key]}</b></TypeBadge></li>)}</ul>
          : <p className={ui.muted}>None</p>}
      </div>;
    })}
  </section>;
}

function TypeMatrix() {
  return <div className={ui.tableRegion} role="region" aria-label="Full type effectiveness matrix" tabIndex={0}>
    <table className={`${ui.table} ${styles.matrix}`}>
      <caption>Attacking type ↓ · Defending type →</caption>
      <thead><tr><th scope="col">Attack</th>{TYPE_LIST.map(type => <th key={type} scope="col"><TypeBadge type={type} /></th>)}</tr></thead>
      <tbody>{TYPE_LIST.map(type => {
        const matchup = calculateDamageDealt(type);
        return <tr key={type}><th scope="row"><TypeBadge type={type} /></th>
          {TYPE_LIST.map(target => {
            const factor = matchup.x2.includes(target) ? 'x2' : matchup.x05.includes(target) ? 'x05' : matchup.x0.includes(target) ? 'x0' : 'x1';
            return <td key={target} data-factor={factor}>{factors[factor]}</td>;
          })}
        </tr>;
      })}</tbody>
    </table>
  </div>;
}

export default function TypeDex() {
  const [primary, setPrimary] = useState('fire');
  const [secondary, setSecondary] = useState('');
  const [slot, setSlot] = useState<'primary' | 'secondary'>('primary');
  const [view, setView] = useState<'both' | 'attack' | 'defense'>('both');
  const [matrix, setMatrix] = useState(false);
  const active = slot === 'primary' ? primary : secondary;

  function selectType(type: string) {
    if (slot === 'secondary') {
      setSecondary(type);
    } else {
      setPrimary(type);
      if (secondary === type) setSecondary('');
    }
  }

  return <EncyclopediaPage accent="type">
    <EncyclopediaHero eyebrow="Elemental matchups" title="Type Dex" description="Choose one or two types to see how attacks hit and which damage they resist." count={TYPE_LIST.length} unit="types" icon={Layers} />
    <section className={styles.picker} aria-label="Type selectors">
      <div className={styles.pickerHeader}>
        <ViewToggle label="Type slot" value={slot} onChange={setSlot} options={slots} />
        <div className={styles.selection}><TypeBadge type={primary} />
          {secondary && <><TypeBadge type={secondary} /><button type="button" className={styles.clear} aria-label="Remove secondary type" onClick={() => setSecondary('')}><X size={16} aria-hidden="true" /></button></>}
        </div>
      </div>
      <div className={styles.palette} role="group" aria-label={slot === 'primary' ? 'Choose primary type' : 'Choose secondary type'}>
        {TYPE_LIST.map(type => {
          const Icon = typeIcons[type];
          return <button key={type} type="button" aria-pressed={active === type} disabled={slot === 'secondary' && type === primary}
            onClick={() => selectType(type)} style={getTypeBadgeStyle(type)}>
            {Icon && <Icon size={17} aria-hidden="true" />}{capitalizeSlug(type)}
          </button>;
        })}
      </div>
    </section>
    <div className={`${ui.toolbar} ${styles.viewBar}`}>
      <ViewToggle label="Matchup view" value={view} onChange={setView} options={views} />
      <button type="button" className={ui.controlButton} aria-expanded={matrix} aria-controls="type-matrix" onClick={() => setMatrix(value => !value)}>
        {matrix ? 'Hide type matrix' : 'Show type matrix'}
      </button>
    </div>
    <div id="type-matrix" hidden={!matrix}>{matrix && <TypeMatrix />}</div>
    <ResultTransition identity={`${view}:${primary}:${secondary}`}>
      <div className={styles.results}>
        {view !== 'attack' && <Matchups type={primary} secondary={secondary || undefined} mode="defense" />}
        {view !== 'defense' && [primary, ...(secondary ? [secondary] : [])].map(type => <Matchups key={type} type={type} mode="attack" />)}
      </div>
    </ResultTransition>
  </EncyclopediaPage>;
}
