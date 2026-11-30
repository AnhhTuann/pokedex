import { useState } from 'react';
import { Layers, Shield, Zap } from 'lucide-react';
import { getTypeBadgeStyle } from '../lib/utils';
import { TYPE_LIST, calculateDamageTaken, calculateDamageDealt, type MatchupResult } from '../utils/typeMatchups';
import styles from '../styles/pages/TypeDex.module.scss';

const views = [
  { value: 'both', label: 'Both' },
  { value: 'defense', label: 'Defense' },
  { value: 'attack', label: 'Attack' },
] as const;

type View = (typeof views)[number]['value'];
type DamageGroups = Omit<MatchupResult, 'x4' | 'x025'> & Partial<Pick<MatchupResult, 'x4' | 'x025'>>;
type Multiplier = keyof MatchupResult;

const factors: Record<Multiplier, string> = {
  x4: '4×', x2: '2×', x1: '1×', x05: '½×', x025: '¼×', x0: '0×',
};

const groupOrder: { defense: string; attack: string; keys: Multiplier[] }[] = [
  { defense: 'Weaknesses', attack: 'Super effective', keys: ['x4', 'x2'] },
  { defense: 'Resistances', attack: 'Not very effective', keys: ['x05', 'x025'] },
  { defense: 'Immunities', attack: 'No effect', keys: ['x0'] },
  { defense: 'Neutral', attack: 'Neutral', keys: ['x1'] },
];

function MatchupPanel({ title, mode, damage }: { title: string; mode: 'defense' | 'attack'; damage: DamageGroups }) {
  const Icon = mode === 'defense' ? Shield : Zap;
  return (
    <section className={styles.panel}>
      <h2><Icon size={19} aria-hidden="true" /> {title}</h2>
      {groupOrder.map(({ keys, ...labels }) => (
        <div className={styles.damageGroup} key={labels[mode]}>
          <h3>{labels[mode]}</h3>
          {keys.some((key) => damage[key]?.length) ? (
            <ul className={styles.chips}>
              {keys.flatMap((key) => damage[key]?.map((type) => (
                <li className={styles.chip} key={type}>
                  <span style={getTypeBadgeStyle(type)}>{type}</span>
                  <strong data-factor={key}>{factors[key]}</strong>
                </li>
              )) ?? [])}
            </ul>
          ) : <p>None</p>}
        </div>
      ))}
    </section>
  );
}

export default function TypeDex() {
  const [primary, setPrimary] = useState('fire');
  const [secondary, setSecondary] = useState('none');
  const [view, setView] = useState<View>('both');
  const types = secondary === 'none' ? [primary] : [primary, secondary];

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h1><Layers aria-hidden="true" /> Type Matchups Dex</h1>
        <p>Compare damage multipliers for single and dual types.</p>
      </header>

      <div className={styles.controls}>
        <label>
          <span>Primary type</span>
          <select value={primary} onChange={(event) => {
            const value = event.target.value;
            setPrimary(value);
            if (value === secondary) setSecondary('none');
          }}>
            {TYPE_LIST.map((type) => <option key={type} value={type}>{type}</option>)}
          </select>
        </label>
        <label>
          <span>Secondary type</span>
          <select value={secondary} onChange={(event) => setSecondary(event.target.value)}>
            <option value="none">None</option>
            {TYPE_LIST.filter((type) => type !== primary).map((type) => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </label>
        <div className={styles.views} role="group" aria-label="Matchup view">
          {views.map(({ value, label }) => (
            <button type="button" key={value} aria-pressed={view === value} onClick={() => setView(value)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.results} data-single={view === 'defense'}>
        {view !== 'attack' && (
          <MatchupPanel title={`Damage taken · ${types.join(' / ')}`} mode="defense" damage={calculateDamageTaken(primary, secondary)} />
        )}
        {view !== 'defense' && types.map((type) => (
          <MatchupPanel key={type} title={`Damage dealt · ${type}`} mode="attack" damage={calculateDamageDealt(type)} />
        ))}
      </div>
    </div>
  );
}
