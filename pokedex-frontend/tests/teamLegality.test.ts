import test from 'node:test';
import assert from 'node:assert/strict';
import { canSelectMove, selectedMoveEvidence } from '../src/utils/teamLegality.js';

test('a version learnset supports the same move in saved display-name and canonical spellings', () => {
  assert.equal(selectedMoveEvidence('Swords Dance', ['Swords Dance'], ['swords-dance']), 'supported');
  assert.equal(selectedMoveEvidence('Swords Dance', ['Swords Dance'], []), 'unknown');
});

test('duplicate moves are rejected across slots, even with different spellings', () => {
  assert.equal(canSelectMove('Swords Dance', ['swords-dance'], 0), true);
  assert.equal(canSelectMove('Swords Dance', ['swords-dance'], 1), false);
  assert.equal(selectedMoveEvidence('Swords Dance', ['Swords Dance', 'swords-dance'], ['swords-dance']), 'unsupported');
});
