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
    unrelated: pokemonLearnset(id:10282,version:"firered"){name}
    legacy: pokemon(id:1){id moves{name}}
  }`);
  assert.deepEqual(data.fire, data.leaf);
  assert.ok(data.fire.some((move: { name: string; learnMethod: string; levelLearnedAt: number }) =>
    move.name === 'vine-whip' && move.learnMethod === 'level-up' && move.levelLearnedAt === 10));
  assert.ok(data.fire.some((move: { learnMethod: string }) => move.learnMethod === 'tm'));
  assert.ok(data.fire.some((move: { learnMethod: string }) => move.learnMethod === 'hm'));
  assert.equal(data.modern, null);
  assert.deepEqual(data.unrelated, []);
  assert.ok(Array.isArray(data.legacy.moves));
});
