import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateActualHP,
  calculateActualOtherStat,
  calculateDamage,
  getNatureModifier,
  type CalculatorMove,
  type CalculatorPokemon,
  type FieldState,
} from '../src/utils/damageCalc.js';

const makePokemon = (overrides: Partial<CalculatorPokemon>): CalculatorPokemon => ({
  id: 1,
  name: 'test',
  types: ['normal'],
  level: 100,
  nature: 'Hardy',
  item: '',
  ability: '',
  status: 'Healthy',
  ivs: {},
  evs: {},
  baseStats: {
    hp: 50,
    attack: 50,
    defense: 50,
    'special-attack': 50,
    'special-defense': 50,
    speed: 50,
  },
  ...overrides,
});

const neutralField: FieldState = {
  weather: 'None',
  terrain: 'None',
  reflect: false,
  lightScreen: false,
  critical: false,
};

test('stat formulas respect level, IV, EV and nature', () => {
  assert.equal(calculateActualHP(50, 31, 252, 100), 304);
  assert.equal(calculateActualOtherStat(50, 31, 252, 100, 1), 199);
  assert.equal(calculateActualOtherStat(50, 31, 252, 100, 1.1), 218);
  assert.equal(getNatureModifier('Adamant', 'attack'), 1.1);
  assert.equal(getNatureModifier('Adamant', 'special-attack'), 0.9);
});

test('status moves deal no damage', () => {
  const pokemon = makePokemon({});
  const result = calculateDamage(
    pokemon,
    pokemon,
    { name: 'Protect', type: 'normal', power: null, damageClass: 'status' },
    neutralField
  );
  assert.equal(result.minDamage, 0);
  assert.equal(result.maxDamage, 0);
});

test('damage roll regression for STAB, partial resistance and Choice Band', () => {
  const attacker = makePokemon({
    name: 'Blaziken',
    types: ['fire'],
    nature: 'Adamant',
    item: 'Choice Band',
    baseStats: {
      hp: 80,
      attack: 100,
      defense: 60,
      'special-attack': 100,
      'special-defense': 60,
      speed: 80,
    },
  });
  const defender = makePokemon({
    name: 'Swampert',
    types: ['water', 'ground'],
    nature: 'Bold',
    baseStats: {
      hp: 100,
      attack: 85,
      defense: 90,
      'special-attack': 85,
      'special-defense': 90,
      speed: 60,
    },
  });
  const move: CalculatorMove = {
    name: 'Flare Blitz',
    type: 'fire',
    power: 120,
    damageClass: 'physical',
  };

  const result = calculateDamage(attacker, defender, move, neutralField);

  assert.equal(result.defHP, 341);
  assert.equal(result.effectiveness, 0.5);
  assert.equal(result.isStab, true);
  assert.equal(result.rolls.length, 16);
  assert.equal(result.minDamage, 105);
  assert.equal(result.maxDamage, 125);
  assert.equal(result.minDamage, result.rolls[0]);
  assert.equal(result.maxDamage, result.rolls[result.rolls.length - 1]);
  assert.ok(result.maxDamage > result.minDamage);
});

test('immune matchup produces zero damage', () => {
  const attacker = makePokemon({ types: ['ground'] });
  const defender = makePokemon({ types: ['flying'] });
  const result = calculateDamage(
    attacker,
    defender,
    { name: 'Earthquake', type: 'ground', power: 100, damageClass: 'physical' },
    neutralField
  );
  assert.equal(result.effectiveness, 0);
  assert.equal(result.maxDamage, 0);
});

test('critical singles damage ignores screens and rounds before the random roll', () => {
  const pokemon = makePokemon({ types: ['grass'] });
  const move = { name: 'Tackle', type: 'normal', power: 50, damageClass: 'physical' };
  const result = calculateDamage(pokemon, pokemon, move, { ...neutralField, critical: true, reflect: true });
  assert.deepEqual(result.rolls, [56, 56, 57, 58, 58, 59, 60, 60, 61, 62, 62, 63, 64, 64, 65, 66]);
});

test('non-immune direct damage has a one-HP floor after damage modifiers', () => {
  const attacker = makePokemon({ level: 1, status: 'Burned' });
  const defender = makePokemon({ level: 100, types: ['water', 'rock'] });
  const move = { name: 'Ember', type: 'fire', power: 40, damageClass: 'special' };
  const result = calculateDamage(attacker, defender, move, { ...neutralField, weather: 'Rain', lightScreen: true });
  assert.deepEqual(result.rolls, Array(16).fill(1));
});

test('fixed-damage and variable-power moves with missing power report unsupported', () => {
  const pokemon = makePokemon({});
  const result = calculateDamage(
    pokemon,
    pokemon,
    { name: 'Seismic Toss', type: 'fighting', power: null, damageClass: 'physical' },
    neutralField,
  );
  assert.match(result.unsupportedReason ?? '', /fixed base power/);
  assert.deepEqual(result.rolls, []);
});

test('placeholder base power and Eviolite defender eligibility do not produce misleading damage', () => {
  const attacker = makePokemon({});
  const defender = makePokemon({ item: 'Eviolite' });
  const move = { name: 'Ruination', type: 'dark', power: 1, damageClass: 'special' };
  assert.match(calculateDamage(attacker, attacker, move, neutralField).unsupportedReason ?? '', /fixed base power/);
  assert.match(calculateDamage(attacker, defender, { ...move, power: 50 }, neutralField).unsupportedReason ?? '', /evolution eligibility/);
});

test('a Rock defender gains special defense from sand without changing physical defense', () => {
  const attacker = makePokemon({ types: ['grass'] });
  const defender = makePokemon({ types: ['rock'] });
  const move = { name: 'Pound', type: 'normal', power: 50, damageClass: 'physical' };
  const field = { ...neutralField, weather: 'Sandstorm' } as const;
  assert.equal(calculateDamage(attacker, defender, move, field).maxDamage, 22);
  assert.equal(calculateDamage(attacker, defender, { ...move, name: 'Round', damageClass: 'special' }, field).maxDamage, 15);
});

test('Psyshock uses Defense while remaining a special attack for screens and item rules', () => {
  const attacker = makePokemon({ item: 'Choice Specs', status: 'Burned' });
  const defender = makePokemon({ item: 'Assault Vest', types: ['rock'], baseStats: { hp: 50, defense: 50, 'special-defense': 200 } });
  const move = { name: 'Psyshock', type: 'psychic', power: 80, damageClass: 'special' };
  const field = { ...neutralField, weather: 'Sandstorm', reflect: true } as const;
  assert.equal(calculateDamage(attacker, defender, move, field).maxDamage, 102);
  assert.equal(calculateDamage(attacker, defender, move, { ...field, lightScreen: true }).maxDamage, 51);
});
