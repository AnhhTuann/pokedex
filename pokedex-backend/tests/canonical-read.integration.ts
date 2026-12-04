import assert from 'node:assert/strict';
import { test } from 'node:test';

const endpoint = new URL(process.env.POKEDEX_TEST_PREVIEW_GRAPHQL ?? 'http://127.0.0.1:3002/graphql');
assert.equal(endpoint.hostname, '127.0.0.1');
assert.equal(endpoint.pathname, '/graphql');

async function graphql(query: string) {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ query }),
    signal: AbortSignal.timeout(15000),
  });
  assert.ok(response.ok);
  const body = await response.json();
  assert.equal(body.errors, undefined);
  return body.data;
}

test('preview aliases retain requested IDs and artwork while ordinary catalog results use only canonical rows', async () => {
  for (const [legacy, canonical, name] of [
    [10154, 10282, 'meganium-mega'], [10160, 10283, 'feraligatr-mega'], [10500, 10286, 'emboar-mega'],
  ]) {
    const data = await graphql(`{
      alias: pokemon(id:${legacy}) {id canonicalId name image abilityAssignments{name slot hidden shortEffect}}
      canonical: pokemon(id:${canonical}) {id name image}
      list: pokemonList(search:"${name}",limit:10) {results{id}}
      numeric: pokemonList(search:"${legacy}",limit:10) {results{id}}
      explicit: pokemonList(ids:[${legacy}],limit:1) {results{id image}}
    }`);
    assert.equal(data.alias.id, legacy);
    assert.equal(data.alias.canonicalId, canonical);
    assert.equal(data.alias.name, name);
    assert.equal(data.alias.image, data.canonical.image);
    assert.deepEqual(data.list.results, [{ id: canonical }]);
    assert.deepEqual(data.numeric.results, [{ id: canonical }]);
    assert.deepEqual(data.explicit.results, [{ id: legacy, image: data.canonical.image }]);
    assert.equal(data.alias.abilityAssignments[0]?.slot, 1);
    assert.ok(data.alias.abilityAssignments[0]?.shortEffect);
  }
});

test('FireRed and LeafGreen return the same reviewed version group with separate TM and HM methods', async () => {
  const data = await graphql(`{
    fire: pokemonLearnset(id:1,version:"firered"){name learnMethod levelLearnedAt sourceOrder}
    leaf: pokemonLearnset(id:1,version:"leafgreen"){name learnMethod levelLearnedAt sourceOrder}
    modern: pokemonLearnset(id:1,version:"scarlet"){name}
    expansion: pokemonLearnset(id:1,version:"the-teal-mask-scarlet"){name}
    unrelated: pokemonLearnset(id:10282,version:"firered"){name}
    legacy: pokemon(id:1){id moves{name}}
  }`);
  assert.deepEqual(data.fire, data.leaf);
  assert.ok(data.fire.some((move: { name: string; learnMethod: string; levelLearnedAt: number }) =>
    move.name === 'vine-whip' && move.learnMethod === 'level-up' && move.levelLearnedAt === 10));
  assert.ok(data.fire.some((move: { learnMethod: string }) => move.learnMethod === 'tm'));
  assert.ok(data.fire.some((move: { learnMethod: string }) => move.learnMethod === 'hm'));
  assert.ok(data.modern.length > 0);
  assert.equal(data.expansion, null);
  assert.deepEqual(data.unrelated, []);
  assert.ok(Array.isArray(data.legacy.moves));
});

test('colliding form IDs resolve separately from preserved Mega aliases', async () => {
  for (const [publicId, sourceId, parent, name, legacyName] of [
    [20010154, 10154, 777, 'togedemaru-totem', 'meganium-mega'],
    [20010160, 10160, 25, 'pikachu-world-cap', 'feraligatr-mega'],
  ]) {
    const data = await graphql(`{
      form:pokemon(id:${publicId}){id name speciesId sourcePokemonId image shinyImage canonicalId}
      base:pokemon(id:${parent}){alternativeForms{id name}}
      legacy:pokemon(id:${sourceId}){name}
      list:pokemonList(search:"${name}",limit:10){results{id name}}
    }`);
    assert.equal(data.form.id, publicId);
    assert.equal(data.form.sourcePokemonId, sourceId);
    assert.equal(data.form.speciesId, parent);
    assert.equal(data.form.canonicalId, null);
    assert.ok(data.form.image.endsWith('/' + sourceId + '.png'));
    assert.ok(data.form.shinyImage?.endsWith(`/official-artwork/shiny/${sourceId}.png`));
    assert.ok(data.base.alternativeForms.some((form: { id: number; name: string }) => form.id === publicId && form.name === name));
    assert.equal(data.legacy.name, legacyName);
    assert.deepEqual(data.list.results, [{ id: publicId, name }]);
  }
});

test('expanded learnsets select exact classic group and evolution criteria retain branching and item identity', async () => {
  const data = await graphql(`{
    emerald:pokemonLearnset(id:1,version:"emerald"){name learnMethod levelLearnedAt}
    platinum:pokemonLearnset(id:1,version:"platinum"){name learnMethod levelLearnedAt}
    heartgold:pokemonLearnset(id:1,version:"heartgold"){name learnMethod levelLearnedAt}
    soulsilver:pokemonLearnset(id:1,version:"soulsilver"){name learnMethod levelLearnedAt}
    eevee:pokemon(id:133){evolutionConditions{fromId toId trigger sourceVersionGroup criteria{key value externalId}}}
    phione:pokemon(id:489){evolutionConditions{toId}}
  }`);
  assert.ok(data.emerald.length > 0 && data.platinum.length > 0);
  assert.notDeepEqual(data.emerald, data.platinum);
  assert.deepEqual(data.heartgold, data.soulsilver);
  const eevee = data.eevee.evolutionConditions;
  assert.ok(new Set(eevee.filter((row: { fromId: number }) => row.fromId === 133).map((row: { toId: number }) => row.toId)).size >= 6);
  const water = eevee.find((row: { fromId: number; toId: number; trigger: string }) => row.fromId === 133 && row.toId === 134 && row.trigger === 'use-item');
  assert.ok(water.criteria.some((condition: { key: string; value: string }) => condition.key === 'trigger_item_id' && condition.value === 'water-stone'));
  assert.deepEqual(data.phione.evolutionConditions, []);
});

test('encounter slots retain source identity, conditions and exact game versions', async () => {
  const data = await graphql(`{
    yellow: pokemon(id:25){encounters(version:"yellow"){versionName locationName method minLevel maxLevel chance conditions sourceId sourceSlotId}}
    scarlet: pokemon(id:25){encounters(version:"scarlet"){versionName}}
    area:getLocationEncounters(locationName:"pallet-town-area",version:"yellow"){versionName method pokemon{id}}
    unrelated:getLocationEncounters(locationName:"pallet-town-area",version:"scarlet"){versionName}
    swarm:getLocationEncounters(locationName:"valley-windworks-area",version:"diamond"){id method conditions sourceSlotId}
    versions:getEncounterVersions
  }`);
  const slot = data.yellow.encounters.find((row: { method: string }) => row.method === 'gift');
  assert.equal(slot.versionName, 'yellow');
  assert.equal(slot.locationName, 'pallet-town-area');
  assert.deepEqual([slot.minLevel, slot.maxLevel, slot.chance, slot.conditions], [5, 5, 100, []]);
  assert.ok(slot.sourceId > 0 && slot.sourceSlotId > 0);
  assert.ok(data.yellow.encounters.every((row: { versionName: string }) => row.versionName === 'yellow'));
  assert.ok(data.area.some((row: { pokemon: { id: number }; method: string }) => row.pokemon.id === 25 && row.method === 'gift'));
  assert.deepEqual(data.scarlet.encounters, []);
  assert.deepEqual(data.unrelated, []);
  const swarm = data.swarm.filter((row: { conditions: string[]; method: string }) => row.method === 'walk' && row.conditions.includes('swarm-yes'));
  assert.ok(swarm.length > 1);
  assert.equal(new Set(swarm.map((row: { id: number }) => row.id)).size, swarm.length);
  assert.ok(data.versions.includes('the-isle-of-armor-sword'));
  assert.ok(!data.versions.includes('scarlet'));
});

test('history distinguishes damage rules, form evolution and unknown availability', async () => {
  const data = await graphql(`{
    gen1:moveVersionProperties(name:"bite",version:"red"){type damageClass categoryRule}
    gen2:moveVersionProperties(name:"bite",version:"gold"){type damageClass categoryRule}
    gen4:moveVersionProperties(name:"bite",version:"platinum"){type damageClass categoryRule}
    cubone:pokemon(id:104){evolutionConditions{fromId toId sourceVersionGroup criteria{key value}}}
    yellow:teamGameEvidence(id:25,version:"yellow",item:"leftovers"){pokemon form abilityMechanic heldItem moves}
    keyItem:teamGameEvidence(id:25,version:"platinum",item:"bicycle"){heldItem}
    emerald:teamGameEvidence(id:1,version:"emerald"){abilities{name slot hidden}}
    modern:teamGameEvidence(id:1,version:"scarlet"){pokemon abilities{name hidden}}
    oldGengar:teamGameEvidence(id:94,version:"emerald"){abilities{name}}
    newGengar:teamGameEvidence(id:94,version:"sun"){abilities{name}}
    master:getAllItems(search:"master-ball",limit:10){results{id name}}
    learnsetVersions:pokemonLearnsetVersions(id:1)
    references:specialMoveReferences{name classification}
    selectable:getAllMoves(search:"struggle",limit:10){results{name}}
  }`);
  assert.deepEqual(data.gen1, { type: 'normal', damageClass: 'physical', categoryRule: 'type-based' });
  assert.deepEqual(data.gen2, { type: 'dark', damageClass: 'special', categoryRule: 'type-based' });
  assert.deepEqual(data.gen4, { type: 'dark', damageClass: 'physical', categoryRule: 'move-based' });
  assert.ok(data.cubone.evolutionConditions.some((row: { toId: number }) => row.toId === 10115));
  assert.equal(data.yellow.pokemon, 'supported');
  assert.equal(data.yellow.form, 'supported');
  assert.equal(data.yellow.abilityMechanic, 'unsupported');
  assert.equal(data.yellow.heldItem, 'unsupported');
  assert.equal(data.keyItem.heldItem, 'unsupported');
  assert.ok(data.yellow.moves.includes('thunderbolt'));
  assert.deepEqual(data.emerald.abilities, [{ name: 'overgrow', slot: 1, hidden: false }]);
  assert.equal(data.modern.pokemon, 'unknown');
  assert.ok(data.modern.abilities.some((ability: { name: string; hidden: boolean }) => ability.name === 'chlorophyll' && ability.hidden));
  assert.deepEqual(data.oldGengar.abilities, [{ name: 'levitate' }]);
  assert.deepEqual(data.newGengar.abilities, [{ name: 'cursed-body' }]);
  assert.ok(data.learnsetVersions.includes('scarlet'));
  assert.ok(!data.learnsetVersions.includes('the-teal-mask-scarlet'));
  const itemId = data.master.results.find((entry: { name: string }) => entry.name === 'master-ball').id;
  const priceData = await graphql(`{itemVersionPrices(id:${itemId}){versionGroup purchasePrice sellPrice purchaseState}}`);
  const price = priceData.itemVersionPrices.find((entry: { versionGroup: string }) => entry.versionGroup === 'red-blue');
  assert.deepEqual(price, { versionGroup: 'red-blue', purchasePrice: null, sellPrice: 0, purchaseState: 'non-purchasable' });
  assert.equal(data.references.length, 104);
  assert.ok(data.references.some((move: { name: string }) => move.name === 'struggle'));
  assert.ok(data.selectable.results.every((move: { name: string }) => move.name !== 'struggle'));
});
