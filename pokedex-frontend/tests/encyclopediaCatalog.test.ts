import assert from 'node:assert/strict';
import test from 'node:test';
import { catalogSearch, sortMoveCatalog } from '../src/features/encyclopedia/catalog';

test('move sorting uses the complete input, keeps zero and sends missing values last', () => {
  const rows = [
    { name: 'alpha', power: null },
    { name: 'beta', power: 0 },
    { name: 'zeta', power: 100 },
    { name: 'gamma', power: 100 },
  ];
  assert.deepEqual(sortMoveCatalog(rows, 'power').map(row => row.name), ['gamma', 'zeta', 'beta', 'alpha']);
  assert.deepEqual(rows.map(row => row.name), ['alpha', 'beta', 'zeta', 'gamma']);
});

test('catalog searches accept displayed names and slugs', () => {
  assert.equal(catalogSearch('  Swords  Dance  '), 'swords-dance');
  assert.equal(catalogSearch('swords-dance'), 'swords-dance');
  assert.equal(catalogSearch('Poké Ball'), 'poke-ball');
});
