import assert from 'node:assert/strict';
import test from 'node:test';
import { comparePokemonStats } from '../src/components/comparePokemonStats';

const ordered = [
  { name: 'hp', value: 45 },
  { name: 'attack', value: 49 },
  { name: 'defense', value: 49 },
  { name: 'special-attack', value: 65 },
  { name: 'special-defense', value: 65 },
  { name: 'speed', value: 45 },
];

test('comparison maps reordered stats to the six canonical axes by name', () => {
  const right = [...ordered].reverse().map(stat => ({
    ...stat, value: stat.name === 'special-defense' ? 80 : stat.value,
  }));
  const result = comparePokemonStats(ordered, right);
  assert.deepEqual(result.rows.map(row => row.key), ordered.map(stat => stat.name));
  assert.deepEqual(result.rows.map(row => row.b), [45, 49, 49, 65, 80, 45]);
  assert.equal(result.totalA, 318);
  assert.equal(result.totalB, 333);
  assert.equal(result.max, 255);
});

test('comparison expands the shared scale and distinguishes missing values from zero', () => {
  const result = comparePokemonStats([{ name: 'hp', value: 300 }], [{ name: 'hp', value: 0 }]);
  assert.equal(result.max, 300);
  assert.deepEqual(result.rows.map(row => row.b), [0, null, null, null, null, null]);
  assert.equal(result.totalA, null);
  assert.equal(result.totalB, null);
});
