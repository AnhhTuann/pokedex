import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateHistoricalDamage, historicalItemSupported, historicalProfile } from '../src/utils/historicalDamage';
import type { CalculatorPokemon, FieldState } from '../src/utils/damageCalc';

const field: FieldState = { weather: 'None', terrain: 'None', reflect: false, lightScreen: false, critical: false };
const combatant = (name: string, ability: string): CalculatorPokemon => ({
  name, ability, id: 1, types: [], level: 50, nature: 'Hardy', item: 'None', status: 'Healthy',
  ivs: {}, evs: {}, baseStats: {},
});

test('historical profiles use generation-specific stats and types', () => {
  assert.equal(historicalProfile('platinum', 'alakazam')?.baseStats['special-defense'], 85);
  assert.deepEqual(historicalProfile('black', 'clefairy')?.types, ['normal']);
  assert.equal(historicalProfile('black', 'furfrou'), null);
});

test('Platinum applies historical rolls, STAB and type effectiveness', () => {
  const result = calculateHistoricalDamage('platinum', combatant('gengar', 'levitate'), combatant('alakazam', 'synchronize'), {
    name: 'shadow-ball', power: 80, type: 'ghost', damageClass: 'special',
  }, field);
  assert.deepEqual(result?.rolls, [132, 132, 134, 134, 138, 138, 140, 140, 144, 144, 146, 146, 150, 150, 152, 156]);
  assert.equal(result?.defHP, 130);
});

test('Black applies Flash Fire and rejects moves with missing historical power', () => {
  const attack = combatant('charizard', 'blaze');
  const defender = combatant('houndoom', 'flash-fire');
  const move = { name: 'flamethrower', power: 95, type: 'fire', damageClass: 'special' };
  assert.equal(calculateHistoricalDamage('black', attack, defender, move, field)?.maxDamage, 0);
  assert.equal(calculateHistoricalDamage('black', attack, defender, { ...move, power: null }, field), null);
  assert.equal(historicalItemSupported('platinum', 'Eviolite'), false);
  assert.equal(historicalItemSupported('black', 'Eviolite'), true);
});
