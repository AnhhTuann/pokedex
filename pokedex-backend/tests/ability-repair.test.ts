import assert from 'node:assert/strict';
import test from 'node:test';
import { abilityCatalog, planAbilityLinks } from '../scripts/ability-repair-core.js';

const abilitiesCsv = 'id,identifier,generation_id,is_main_series\n34,chlorophyll,3,1\n65,overgrow,3,1\n10001,mountaineer,4,0';
const pokemonCsv = 'id,identifier,species_id,height,weight,base_experience,order,is_default\n1,bulbasaur,1,7,69,64,1,1';
const linksCsv = 'pokemon_id,ability_id,is_hidden,slot\n1,65,0,1\n1,34,1,3';
const bulbasaur = {id: 901, pokedexNumber: 1, name: 'bulbasaur', speciesId: 1};

test('stable ability IDs and main series eligibility do not depend on contiguous IDs', () => {
  const source = abilityCatalog(abilitiesCsv);
  assert.equal(source.get('chlorophyll')?.sourceId, 34);
  assert.equal(source.get('overgrow')?.sourceId, 65);
  assert.equal(source.get('mountaineer')?.mainSeries, false);
  assert.throws(() => abilityCatalog(abilitiesCsv + '\n65,other,3,1'));
});

test('relationship repair requires agreement on Pokémon ID, slug and species and retains role evidence', () => {
  const plan = planAbilityLinks([bulbasaur, {...bulbasaur, id: 902, speciesId: 2},
    {...bulbasaur, id: 903, name: 'mega-meganium'}], pokemonCsv, linksCsv,
  abilityCatalog(abilitiesCsv), new Set(['overgrow', 'chlorophyll']));
  assert.deepEqual(plan.links[0].assignments, [
    {name: 'overgrow', sourceId: 65, hidden: false, slot: 1},
    {name: 'chlorophyll', sourceId: 34, hidden: true, slot: 3},
  ]);
  assert.deepEqual(plan.deferred.map(x => x.reason), ['unverified-pokemon-identity', 'unverified-pokemon-identity']);
});

test('a missing ability prevents a partial assignment and a malformed source fails closed', () => {
  const source = abilityCatalog(abilitiesCsv);
  assert.deepEqual(planAbilityLinks([bulbasaur], pokemonCsv, linksCsv, source, new Set(['overgrow'])).links, []);
  assert.throws(() => planAbilityLinks([bulbasaur], pokemonCsv, linksCsv + '\n1,65,0,3', source, new Set()));
});
