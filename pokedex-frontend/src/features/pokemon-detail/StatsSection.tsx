import { motion, useReducedMotion } from 'motion/react';
import { STAT_COLORS } from '../../lib/utils';
import styles from '../../styles/features/PokemonDetailDialog.module.scss';

const labels: Record<string, string> = {
  hp: 'HP', attack: 'Attack', defense: 'Defense',
  'special-attack': 'Sp. Attack', 'special-defense': 'Sp. Defense', speed: 'Speed',
};

export function StatsSection({ stats }: { stats: { name: string; value: number }[] }) {
  const reduceMotion = useReducedMotion();
  return (
    <section className={styles.panel}>
      <div className={styles.panelHeading}>
        <h3>Base stats</h3>
        <span className={styles.total}>Total <strong>{stats.reduce((total, stat) => total + stat.value, 0)}</strong></span>
      </div>
      <dl className={styles.statsList}>
        {stats.map((stat, index) => (
          <div className={styles.statRow} key={stat.name}>
            <dt>{labels[stat.name] ?? stat.name}</dt>
            <dd>{stat.value}</dd>
            <div className={styles.statTrack} aria-hidden="true">
              <motion.span
                initial={reduceMotion ? false : { scaleX: 0 }}
                animate={{ scaleX: Math.max(0, Math.min(1, stat.value / 255)) }}
                transition={{ duration: reduceMotion ? 0 : 0.55, delay: reduceMotion ? 0 : index * 0.035 }}
                style={{ background: STAT_COLORS[index % STAT_COLORS.length] }}
              />
            </div>
          </div>
        ))}
      </dl>
    </section>
  );
}
