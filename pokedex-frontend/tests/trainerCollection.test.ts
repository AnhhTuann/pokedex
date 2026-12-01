import assert from 'node:assert/strict';
import test from 'node:test';
import { collectionProgress } from '../src/features/trainer-tools/collection';

test('tracked forms remain independent while National progress counts a species only once', () => {
  const pokemon = [{ id: 6, speciesId: 6 }, { id: 10034, speciesId: 6 }, { id: 25, speciesId: 25 }];
  assert.deepEqual(collectionProgress(pokemon, new Set([6, 10034, 99999]), new Set([25])), {
    total: 2, caught: 1, shiny: 1, entries: 3, caughtEntries: 2, shinyEntries: 1,
  });
});

test('regional progress uses recorded regional numbers and does not conflate missing numbers with species IDs', () => {
  const pokemon = [{ id: 6, speciesId: 6, regionalNumber: 25 }, { id: 10034, speciesId: 6, regionalNumber: 25 }, { id: 25, speciesId: 25, regionalNumber: null }];
  assert.deepEqual(collectionProgress(pokemon, new Set([10034]), new Set([25]), true), {
    total: 2, caught: 1, shiny: 1, entries: 3, caughtEntries: 1, shinyEntries: 1,
  });
});
