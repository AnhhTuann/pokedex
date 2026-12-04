import { calculate, Field, Generations, Move, Pokemon, toID, type StatsTable } from '@smogon/calc';
import type { CalculatorMove, CalculatorPokemon, DamageResult, FieldState } from './damageCalc';

import { historicalVersions, type HistoricalVersion } from './historicalVersions';

function generation(version: HistoricalVersion) {
  return Generations.get(historicalVersions[version]);
}

const statNames = { hp: 'hp', atk: 'attack', def: 'defense', spa: 'special-attack', spd: 'special-defense', spe: 'speed' } as const;

export function historicalProfile(version: HistoricalVersion, slug: string) {
  const species = generation(version).species.get(toID(slug));
  if (!species) return null;
  return {
    types: species.types.map(type => type.toLowerCase()),
    baseStats: Object.fromEntries(Object.entries(statNames).map(([abbr, name]) => [name, species.baseStats[abbr as keyof StatsTable]])),
  };
}

export function historicalItemSupported(version: HistoricalVersion, item: string) {
  return item === 'None' || Boolean(generation(version).items.get(toID(item)));
}

function stats(values: Record<string, number>): Partial<StatsTable> {
  return Object.fromEntries(Object.entries(statNames).flatMap(([abbr, name]) =>
    values[name] === undefined ? [] : [[abbr, values[name]]]));
}

export function historicalMoveSupported(version: HistoricalVersion, move: CalculatorMove) {
  const data = generation(version).moves.get(toID(move.name));
  return Boolean(data && move.power != null && move.power > 1 && data.basePower > 1 &&
    move.damageClass !== 'status' && !data.multihit && move.type === data.type.toLowerCase() &&
    move.damageClass === data.category?.toLowerCase());
}

export function calculateHistoricalDamage(
  version: HistoricalVersion, attacker: CalculatorPokemon, defender: CalculatorPokemon, move: CalculatorMove, field: FieldState,
): DamageResult | null {
  const gen = generation(version);
  const moveData = gen.moves.get(toID(move.name));
  const attackSpecies = gen.species.get(toID(attacker.name));
  const defenseSpecies = gen.species.get(toID(defender.name));
  if (!moveData || !attackSpecies || !defenseSpecies) return null;
  if (move.power == null || !historicalMoveSupported(version, move) ||
      !historicalItemSupported(version, attacker.item) || !historicalItemSupported(version, defender.item) ||
      !gen.abilities.get(toID(attacker.ability)) || !gen.abilities.get(toID(defender.ability))) return null;
  const combatant = (name: string, input: CalculatorPokemon) => new Pokemon(gen, name, {
    level: input.level, nature: input.nature, ability: gen.abilities.get(toID(input.ability))?.name,
    item: input.item === 'None' ? undefined : input.item,
    status: input.status === 'Burned' ? 'brn' : input.status === 'Paralyzed' ? 'par' : '',
    ivs: stats(input.ivs), evs: stats(input.evs),
  });
  const relevantMove = new Move(gen, moveData.name, { isCrit: field.critical, overrides: { basePower: move.power } });
  const defending = combatant(defenseSpecies.name, defender);
  const result = calculate(gen, combatant(attackSpecies.name, attacker), defending, relevantMove, new Field({
    gameType: 'Singles', weather: field.weather === 'None' ? undefined : field.weather === 'Sandstorm' ? 'Sand' : field.weather,
    defenderSide: { isReflect: field.reflect, isLightScreen: field.lightScreen },
  }));
  if (typeof result.damage !== 'number' && result.damage.some(value => typeof value !== 'number')) return null;
  const [minDamage, maxDamage] = result.range();
  const defHP = defending.maxHP();
  const effectiveness = defending.types.reduce((value, type) => value * (gen.types.get(toID(relevantMove.type))?.effectiveness[type] ?? 1), 1);
  return {
    minDamage, maxDamage, defHP, effectiveness,
    minPercent: Number((minDamage * 100 / defHP).toFixed(1)),
    maxPercent: Number((maxDamage * 100 / defHP).toFixed(1)),
    isStab: attackSpecies.types.includes(relevantMove.type),
    rolls: typeof result.damage === 'number' ? [result.damage] : result.damage as number[],
  };
}
