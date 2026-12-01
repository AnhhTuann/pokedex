import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildItemCandidates, pinnedItemSprite, verifyItem } from '../scripts/item-sync-core.js';

const snapshot = {
  items: 'id,identifier,category_id,cost,fling_power,fling_effect_id\n2219,lastrange-ball,34,0,,\n2278,hopo-berry,28,300,,',
  item_categories: 'id,pocket_id,identifier\n34,3,standard-balls\n28,2,pp-recovery',
  item_pockets: 'id,identifier\n3,pokeballs\n2,medicine',
};

test('classifies the transfer marker separately and retains source pocket of Hopo Berry', () => {
  const [strange, hopo] = buildItemCandidates(snapshot, ['lastrange-ball', 'hopo-berry']);
  assert.equal(strange.classification, 'transfer-marker');
  assert.equal(strange.scope?.supported, false);
  assert.equal(hopo.classification, 'berry');
  assert.equal(hopo.category, 'pp-recovery');
  assert.equal(hopo.pocket, 'medicine');
  assert.throws(() => buildItemCandidates(snapshot, ['other']), /absent from pinned item snapshot/);
});

test('scopes flavor and preserves unverified prices as null', () => {
  const [hopo] = buildItemCandidates(snapshot, ['hopo-berry']);
  const live = {
    id: hopo.sourceId, name: hopo.name, category: { name: hopo.category }, cost: null,
    names: [], effect_entries: [], game_indices: [],
    flavor_text_entries: [
      { language: { name: 'en' }, version_group: { name: 'scarlet-violet' }, text: 'Wrong scope' },
      { language: { name: 'en' }, version_group: { name: 'legends-arceus' }, text: 'Scoped description' },
    ],
  };
  const result = verifyItem(hopo, live, hopo.pocket);
  assert.equal(result.officialName, 'Hopo Berry');
  assert.ok(result.reviewedNameSource);
  assert.deepEqual(result.price, { snapshot: 300, live: null, state: 'source-disagreement' });
  assert.equal(result.fields.cost, null);
  assert.equal(result.fields.effect, null);
  assert.equal(result.fields.flavorText, 'Scoped description');
  assert.equal(verifyItem(hopo, live, 'other').metadataConflict, true);
  assert.equal(verifyItem(hopo, { ...live, cost: 300 }, hopo.pocket).fields.cost, 300);
  assert.throws(() => verifyItem(hopo, { ...live, name: 'other' }, hopo.pocket), /identity differs/);
});

test('pins only recognized upstream item sprite URLs', () => {
  assert.match(pinnedItemSprite('https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/tm-normal.png') ?? '',
    /\/[0-9a-f]{40}\/sprites\/items\/tm-normal\.png$/);
  assert.equal(pinnedItemSprite('https://example.com/sprites/items/tm-normal.png'), null);
  assert.equal(pinnedItemSprite('https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/../tm-normal.png'), null);
});
