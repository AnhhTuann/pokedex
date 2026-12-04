import { catalogSearch } from '../features/encyclopedia/catalog';
import { TYPE_CHART } from './typeMatchups';

export interface NatureEffect {
  increased: string | null;
  decreased: string | null;
}

export const NATURE_EFFECTS: Record<string, NatureEffect> = {
  Hardy: { increased: null, decreased: null },
  Lonely: { increased: 'attack', decreased: 'defense' },
  Brave: { increased: 'attack', decreased: 'speed' },
  Adamant: { increased: 'attack', decreased: 'special-attack' },
  Naughty: { increased: 'attack', decreased: 'special-defense' },
  Bold: { increased: 'defense', decreased: 'attack' },
  Docile: { increased: null, decreased: null },
  Relaxed: { increased: 'defense', decreased: 'speed' },
  Impish: { increased: 'defense', decreased: 'special-attack' },
  Lax: { increased: 'defense', decreased: 'special-defense' },
  Timid: { increased: 'speed', decreased: 'attack' },
  Hasty: { increased: 'speed', decreased: 'defense' },
  Serious: { increased: null, decreased: null },
  Jolly: { increased: 'speed', decreased: 'special-attack' },
  Naive: { increased: 'speed', decreased: 'special-defense' },
  Modest: { increased: 'special-attack', decreased: 'attack' },
  Mild: { increased: 'special-attack', decreased: 'defense' },
  Quiet: { increased: 'special-attack', decreased: 'speed' },
  Rash: { increased: 'special-attack', decreased: 'special-defense' },
  Bashful: { increased: null, decreased: null },
  Calm: { increased: 'special-defense', decreased: 'attack' },
  Gentle: { increased: 'special-defense', decreased: 'defense' },
  Sassy: { increased: 'special-defense', decreased: 'speed' },
  Careful: { increased: 'special-defense', decreased: 'special-attack' },
  Quirky: { increased: null, decreased: null }
};

export interface CalculatorPokemon {
  id: number;
  name: string;
  types: string[];
  level: number;
  nature: string;
  item: string;
  ability: string;
  status: string; // 'Healthy', 'Burned', 'Paralyzed', 'Asleep', 'Poisoned'
  ivs: Record<string, number>;
  evs: Record<string, number>;
  baseStats: Record<string, number>;
}

export interface CalculatorMove {
  name: string;
  type: string;
  power: number | null;
  damageClass: string; // 'physical', 'special', 'status'
}

const DEFENSE_TARGETING_MOVES = new Set(['psyshock', 'psystrike', 'secret-sword']);

export function getDefenseStat(move: CalculatorMove): 'defense' | 'special-defense' {
  return move.damageClass === 'physical' || DEFENSE_TARGETING_MOVES.has(catalogSearch(move.name))
    ? 'defense' : 'special-defense';
}

export interface FieldState {
  weather: 'None' | 'Rain' | 'Sun' | 'Sandstorm' | 'Hail';
  terrain: 'None' | 'Electric' | 'Grassy' | 'Misty' | 'Psychic';
  reflect: boolean;
  lightScreen: boolean;
  critical: boolean;
}

export interface DamageResult {
  minDamage: number;
  maxDamage: number;
  minPercent: number;
  maxPercent: number;
  defHP: number;
  effectiveness: number;
  isStab: boolean;
  unsupportedReason?: string;
  rolls: number[];
}

// Helper calculation formulas
export const calculateActualHP = (base: number, iv: number, ev: number, level: number): number => {
  if (base === 1) return 1; // Shedinja HP safety cap
  return Math.floor(((2 * base + iv + Math.floor(ev / 4)) * level) / 100) + level + 10;
};

export const calculateActualOtherStat = (
  base: number,
  iv: number,
  ev: number,
  level: number,
  natureModifier: number
): number => {
  return Math.floor((Math.floor(((2 * base + iv + Math.floor(ev / 4)) * level) / 100) + 5) * natureModifier);
};

export const getNatureModifier = (natureName: string, statName: string): number => {
  const effect = NATURE_EFFECTS[natureName];
  if (!effect) return 1.0;
  if (effect.increased === statName) return 1.1;
  if (effect.decreased === statName) return 0.9;
  return 1.0;
};

// Calculates single type chart effectiveness
const getSingleEffectiveness = (atkType: string, defType: string): number => {
  const chart = TYPE_CHART[defType.toLowerCase()];
  if (!chart) return 1.0;
  const mult = chart[atkType.toLowerCase()];
  return mult !== undefined ? mult : 1.0;
};

// Calculates final dual effectiveness
export const getFinalEffectiveness = (atkType: string, defTypes: string[]): number => {
  let finalMult = 1.0;
  for (const t of defTypes) {
    finalMult *= getSingleEffectiveness(atkType, t);
  }
  return finalMult;
};

// Modern damage modifiers round to nearest with exact halves rounded down.
const roundModifier = (value: number) => Math.ceil(value - 0.5);

// Fixed-power singles calculation for the modern stat and type model.
export function calculateDamage(
  attacker: CalculatorPokemon,
  defender: CalculatorPokemon,
  move: CalculatorMove,
  fieldState: FieldState
): DamageResult {
  const movePower = move.power || 0;
  
  const defHP = calculateActualHP(
    defender.baseStats['hp'] || 50,
    defender.ivs['hp'] !== undefined ? defender.ivs['hp'] : 31,
    defender.evs['hp'] || 0,
    defender.level
  );

  const statusMove = move.damageClass === 'status';
  // The pinned move catalog uses 1 as a placeholder for context-dependent damage.
  const unsupportedReason = !statusMove && (movePower <= 1
    ? 'Damage formula requires a known fixed base power.'
    : defender.item === 'Eviolite'
      ? 'Eviolite requires evolution eligibility data.'
      : undefined);
  if (statusMove || unsupportedReason) {
    return {
      minDamage: 0,
      maxDamage: 0,
      minPercent: 0,
      maxPercent: 0,
      defHP,
      effectiveness: 1,
      isStab: false,
      unsupportedReason: unsupportedReason || undefined,
      rolls: statusMove ? Array(16).fill(0) : []
    };
  }

  // Choose Attack & Defense parameters
  const isPhysical = move.damageClass === 'physical';
  const atkStatName = isPhysical ? 'attack' : 'special-attack';
  const defStatName = getDefenseStat(move);

  const rawAtk = calculateActualOtherStat(
    attacker.baseStats[atkStatName] || 50,
    attacker.ivs[atkStatName] !== undefined ? attacker.ivs[atkStatName] : 31,
    attacker.evs[atkStatName] || 0,
    attacker.level,
    getNatureModifier(attacker.nature, atkStatName)
  );

  const rawDef = calculateActualOtherStat(
    defender.baseStats[defStatName] || 50,
    defender.ivs[defStatName] !== undefined ? defender.ivs[defStatName] : 31,
    defender.evs[defStatName] || 0,
    defender.level,
    getNatureModifier(defender.nature, defStatName)
  );

  // Apply attacker Item bonuses
  let finalAtk = rawAtk;
  if (isPhysical) {
    if (attacker.item === 'Choice Band') finalAtk = roundModifier(finalAtk * 1.5);
    if (attacker.item === 'Light Ball' && attacker.name.toLowerCase().includes('pikachu')) finalAtk = Math.floor(finalAtk * 2.0);
    if (attacker.item === 'Thick Club' && (attacker.name.toLowerCase().includes('cubone') || attacker.name.toLowerCase().includes('marowak'))) finalAtk = Math.floor(finalAtk * 2.0);
  } else {
    if (attacker.item === 'Choice Specs') finalAtk = roundModifier(finalAtk * 1.5);
    if (attacker.item === 'Light Ball' && attacker.name.toLowerCase().includes('pikachu')) finalAtk = Math.floor(finalAtk * 2.0);
  }

  // Apply defender Item bonuses
  let finalDef = rawDef;
  if (defStatName === 'special-defense') {
    if (fieldState.weather === 'Sandstorm' && defender.types.some(type => type.toLowerCase() === 'rock')) {
      finalDef = roundModifier(finalDef * 1.5);
    }
    if (defender.item === 'Assault Vest') finalDef = roundModifier(finalDef * 1.5);
  }

  // Core level base calculation
  const levelCalc = Math.floor((2 * attacker.level) / 5) + 2;

  // Standard damage core (excluding modifiers)
  const baseDamage = Math.floor(
    Math.floor((levelCalc * movePower * finalAtk) / finalDef) / 50
  ) + 2;

  // Apply Weather conditions
  let weatherMod = 1.0;
  if (fieldState.weather === 'Rain') {
    if (move.type.toLowerCase() === 'water') weatherMod = 1.5;
    if (move.type.toLowerCase() === 'fire') weatherMod = 0.5;
  } else if (fieldState.weather === 'Sun') {
    if (move.type.toLowerCase() === 'fire') weatherMod = 1.5;
    if (move.type.toLowerCase() === 'water') weatherMod = 0.5;
  }

  // Critical hit multiplier
  const critMod = fieldState.critical ? 1.5 : 1.0;

  // Same Type Attack Bonus (STAB)
  const isStab = attacker.types.map(t => t.toLowerCase()).includes(move.type.toLowerCase());
  const stabMod = isStab ? 1.5 : 1.0;

  // Type effectiveness multiplier
  const typeMod = getFinalEffectiveness(move.type, defender.types);

  // Status burn reduction (physical moves only)
  const burnMod = (attacker.status === 'Burned' && isPhysical) ? 0.5 : 1.0;

  // Screen shields (Reflect for physical, Light Screen for special - ignored on Critical)
  let screenMod = 1.0;
  if (!fieldState.critical) {
    if (isPhysical && fieldState.reflect) screenMod = 0.5;
    if (!isPhysical && fieldState.lightScreen) screenMod = 0.5;
  }

  // Chain the final modifiers in 12-bit fixed point.
  let finalModifier = screenMod * 4096;
  if (attacker.item === 'Life Orb') finalModifier = Math.round(finalModifier * 5324 / 4096);
  if (attacker.item === 'Expert Belt' && typeMod > 1.0) {
    finalModifier = Math.round(finalModifier * 4915 / 4096);
  }

  const adjustedBase = roundModifier(roundModifier(baseDamage * weatherMod) * critMod);
  const rolls = Array.from({ length: 16 }, (_, index) => {
    if (typeMod === 0) return 0;
    const randomDamage = Math.floor(adjustedBase * (85 + index) / 100);
    const typedDamage = Math.floor(roundModifier(randomDamage * stabMod) * typeMod);
    const burnedDamage = Math.floor(typedDamage * burnMod);
    return roundModifier(Math.max(1, burnedDamage * finalModifier / 4096));
  });

  const minDamage = rolls[0];
  const maxDamage = rolls[rolls.length - 1];

  const minPercent = parseFloat(((minDamage / defHP) * 100).toFixed(1));
  const maxPercent = parseFloat(((maxDamage / defHP) * 100).toFixed(1));

  return {
    minDamage,
    maxDamage,
    minPercent,
    maxPercent,
    defHP,
    effectiveness: typeMod,
    isStab,
    rolls
  };
}
