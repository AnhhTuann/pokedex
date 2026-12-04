import { catalogDisplayName, pokemonDisplayName } from '../../lib/displayName';
import { ArrowRight } from 'lucide-react';
import { assetUrl } from '../../lib/apiConfig';
import { getTypeBadgeColor } from '../../lib/utils';
import { detailName, usePokeResource, type Evolution, type EvolutionNode, type StoredEvolutionCondition } from './detailData';
import styles from '../../styles/features/PokemonDetailDialog.module.scss';

function describe(detail: Record<string, unknown>) {
  const conditions = Object.entries(detail).flatMap(([key, value]) => {
    if (value == null || value === '' || value === false || key === 'trigger' || key === 'version_group') return [];
    if (key === 'min_level') return [`Lv. ${value}`];
    if (typeof value === 'object' && 'name' in value && typeof value.name === 'string') {
      const label = detailName(value.name);
      if (key === 'item') return [`Use ${label}`];
      return [`${detailName(key.replaceAll('_', '-'))}: ${label}`];
    }
    if (key === 'relative_physical_stats') {
      return [value === 0 ? 'Attack equals Defense' : value === 1 ? 'Attack exceeds Defense' : 'Defense exceeds Attack'];
    }
    return [typeof value === 'boolean' ? detailName(key.replaceAll('_', '-')) : `${detailName(key.replaceAll('_', '-'))}: ${value}`];
  });
  const trigger = detail.trigger;
  if (trigger && typeof trigger === 'object' && 'name' in trigger && typeof trigger.name === 'string'
    && !['level-up', 'use-item'].includes(trigger.name)) conditions.unshift(detailName(trigger.name));
  return conditions.join(' · ');
}

function paths(node: EvolutionNode): EvolutionNode[][] {
  return node.evolves_to.length ? node.evolves_to.flatMap(child => paths(child).map(path => [node, ...path])) : [[node]];
}

function describeStored(condition: StoredEvolutionCondition) {
  const labels: Record<string, string> = {
    trigger_item_id: 'Use', held_item_id: 'Held item', minimum_happiness: 'Minimum friendship',
    party_species_id: 'Party Pokémon', trade_species_id: 'Trade for', known_move_id: 'Known move',
  };
  const parts = condition.criteria.map(({ key, value }) => {
    if (key === 'minimum_level') return `Lv. ${value}`;
    if (key === 'condition_expression') return `Source condition ${value}`;
    if (key === 'needs_overworld_rain') return 'Overworld rain';
    if (key === 'relative_physical_stats') return value === '0' ? 'Attack equals Defense'
      : value === '1' ? 'Attack exceeds Defense' : 'Defense exceeds Attack';
    const label = labels[key] ?? detailName(key.replace(/_id$/, '').replaceAll('_', '-'));
    return value === 'true' ? label : `${label}: ${detailName(value)}`;
  });
  if (!['level-up', 'use-item', 'unclassified'].includes(condition.trigger)) parts.unshift(detailName(condition.trigger));
  return parts.join(' + ') || 'Conditions unrecorded';
}

export function EvolutionChain({ conditions, evolutions, speciesId, currentId, shiny, onSelect }: {
  evolutions: Evolution[];
  conditions?: StoredEvolutionCondition[] | null;
  speciesId: number;
  currentId: number;
  shiny: boolean;
  onSelect?: (id: number) => void;
}) {
  const species = usePokeResource<{ evolution_chain: { url: string } | null }>(`pokemon-species/${speciesId}/`);
  const chainPath = species.data?.evolution_chain?.url.match(/evolution-chain\/\d+\/$/)?.[0];
  const chain = usePokeResource<{ chain: EvolutionNode }>(chainPath);
  const byName = new Map(evolutions.map(evolution => [evolution.name.toLowerCase(), evolution]));
  const branches = chain.data && paths(chain.data.chain);
  const showBranches = branches?.length && branches.every(branch => branch.every(node => byName.has(node.species.name)));
  const conditionsFor = (fromId: number, toId: number, fallback: Record<string, unknown>[]) => {
    const stored = conditions?.filter(row => row.fromId === fromId && row.toId === toId);
    if (stored?.length) {
      const groups = new Map<string, Set<string>>();
      for (const condition of stored) {
        const label = describeStored(condition);
        const versions = groups.get(label) ?? new Set<string>();
        versions.add(catalogDisplayName(condition.sourceVersionGroup, 'game'));
        groups.set(label, versions);
      }
      return [...groups].map(([label, versions]) => `${label} · Source: ${[...versions].join(', ')}`);
    }
    if (conditions != null) return ['Conditions unrecorded'];
    return [...new Set(fallback.map(describe).filter(Boolean))];
  };
  const displayedEdges = new Set(showBranches ? branches.flatMap(branch => branch.slice(1).map((stage, index) =>
    `${byName.get(branch[index].species.name)?.id}:${byName.get(stage.species.name)?.id}`)) : []);
  const additional = new Map<string, StoredEvolutionCondition>();
  for (const condition of conditions ?? []) {
    const edge = `${condition.fromId}:${condition.toId}`;
    if (!displayedEdges.has(edge)) additional.set(edge, condition);
  }
  const node = (evolution: Evolution) => (
    <button type="button" className={styles.relatedCard} aria-current={evolution.id === currentId ? 'true' : undefined} disabled={!onSelect} onClick={() => onSelect?.(evolution.id)}
      style={{ borderColor: `color-mix(in srgb, ${getTypeBadgeColor(evolution.types[0])} 45%, var(--border-main))` }}>
      <img src={assetUrl(shiny && evolution.shinyImage ? evolution.shinyImage : evolution.image)} alt="" loading="lazy" />
      <strong>{pokemonDisplayName(evolution.name)}</strong>
    </button>
  );

  return (
    <section className={styles.panel}>
      <h3>Evolution paths</h3>
      {showBranches ? branches.map(branch => (
        <ol key={branch.map(stage => stage.species.name).join(',')} className={styles.branch}>
          {branch.map((stage, index) => (
            <li key={stage.species.name}>
              {index > 0 && <div className={styles.evolutionArrow}>
                <ArrowRight size={18} aria-hidden="true" />
                {conditionsFor(byName.get(branch[index - 1].species.name)!.id, byName.get(stage.species.name)!.id, stage.evolution_details)
                  .map((condition, alternative) => <span key={condition}>{alternative > 0 && 'or '}{condition}</span>)}
              </div>}
              {node(byName.get(stage.species.name)!)}
            </li>
          ))}
        </ol>
      )) : (
        <div className={styles.relatedGrid}>
          {evolutions.map(evolution => (
            <div key={evolution.id}>{node(evolution)}
              <small>{[evolution.minLevel != null ? `Lv. ${evolution.minLevel}` : '', evolution.trigger ? detailName(evolution.trigger) : ''].filter(Boolean).join(' · ')}</small>
            </div>
          ))}
        </div>
      )}
      {additional.size > 0 && <ul className={styles.locationList}>
        {[...additional].map(([edge, condition]) => <li key={edge}>
          <details>
            <summary>{pokemonDisplayName(condition.fromName)} → {pokemonDisplayName(condition.toName)}</summary>
            <div className={styles.encounterDetails}>
              {conditionsFor(condition.fromId, condition.toId, []).map((alternative, index) =>
                <small key={alternative}>{index > 0 && 'or '}{alternative}</small>)}
            </div>
          </details>
        </li>)}
      </ul>}
    </section>
  );
}
