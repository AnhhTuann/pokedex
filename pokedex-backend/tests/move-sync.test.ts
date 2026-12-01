import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildMoveCandidates, verifyMove } from '../scripts/move-sync-core.js';

const snapshot = {
  moves: [
    'id,identifier,generation_id,type_id,power,pp,accuracy,priority,target_id,damage_class_id,effect_id,effect_chance,contest_type_id,contest_effect_id,super_contest_effect_id',
    '553,freeze-shock,5,15,140,5,90,0,10,2,332,30,,,',
    '622,breakneck-blitz--physical,7,1,,1,,0,10,2,1,,,,',
    '896,blazing-torque,9,10,80,10,100,0,10,2,1,,,,',
  ].join('\n'),
  types: 'id,identifier,generation_id,damage_class_id\n1,normal,1,2\n15,ice,1,3\n10,fire,1,3',
  move_damage_classes: 'id,identifier\n2,physical',
  pokemon_moves: 'pokemon_id,version_group_id,move_id,pokemon_move_method_id,level,order,enhancement_level\n646,14,553,1,43,,',
  version_groups: 'id,identifier,generation_id,order\n14,black-2-white-2,5,14',
};

test('move classifications preserve special source slugs and require learnset evidence', () => {
  const [standard, z, npc] = buildMoveCandidates(snapshot, ['freeze-shock', 'breakneck-blitz--physical', 'blazing-torque']);
  assert.deepEqual(standard.snapshotLearnsetGroups, ['black-2-white-2']);
  assert.equal(standard.eligible, true);
  assert.equal(z.classification, 'z-move');
  assert.equal(z.stats.power, null);
  assert.equal(z.eligible, false);
  assert.equal(npc.classification, 'npc-only');
  assert.equal(npc.eligible, false);
  assert.throws(() => buildMoveCandidates(snapshot, ['unknown']), /absent from pinned snapshot/);
});

test('move validation reports changed statistics and preserves absent text', () => {
  const [row] = buildMoveCandidates(snapshot, ['freeze-shock']);
  const result = verifyMove(row, {
    id: 553, name: 'freeze-shock', generation: { url: 'https://pokeapi.co/api/v2/generation/5/' },
    type: { name: 'ice' }, damage_class: { name: 'physical' },
    power: 130, accuracy: 90, pp: 5, effect_entries: [], flavor_text_entries: [],
  });
  assert.deepEqual(result.differences, [{ field: 'power', snapshot: 140, live: 130 }]);
  assert.equal(result.fields.description, null);
  assert.equal(result.fields.effect, null);
  assert.throws(() => verifyMove(row, { id: 1, name: 'pound' }), /identity mismatch/);
});
