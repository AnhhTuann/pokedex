import assert from 'node:assert/strict';
import test from 'node:test';
import { Kind, parse, type SelectionSetNode } from 'graphql';
import { enforceOperationBudget } from '../src/lib/graphqlPolicy.js';

function inspect(source: string) {
  const document = parse(source);
  const fragments = new Map<string, SelectionSetNode>();
  for (const definition of document.definitions) {
    if (definition.kind === Kind.FRAGMENT_DEFINITION) fragments.set(definition.name.value, definition.selectionSet);
  }
  const operation = document.definitions.find((definition) => definition.kind === Kind.OPERATION_DEFINITION);
  assert.ok(operation);
  return enforceOperationBudget(operation.selectionSet, fragments);
}

test('catalog and single auth operations fit within the budget', () => {
  assert.equal(inspect('{ pokemonList(limit: 2147483647) { results { id } totalCount } }').authFields, 0);
  assert.equal(inspect('mutation { login(username: "trainer", password: "placeholder") { user { id } } }').authFields, 1);
});

test('expanded fragments are included in depth and selection limits', () => {
  const nested = 'field { '.repeat(12) + 'id' + ' }'.repeat(12);
  assert.throws(() => inspect(`{ ...Nested } fragment Nested on Query { ${nested} }`), /maximum depth/);
  assert.throws(() => inspect(`{ ${'...Fields '.repeat(241)} } fragment Fields on Query { ping }`), /too complex/);
});

test('root aliases cannot exceed the budget or batch credential work', () => {
  const list = Array.from({ length: 10 }, (_, index) => `p${index}: pokemonList { totalCount }`).join(' ');
  assert.throws(() => inspect(`{ ${list} }`), /too complex/);
  assert.throws(() => inspect('mutation { a: login(username:"a", password:"placeholder") { token } b: login(username:"b", password:"placeholder") { token } }'), /one authentication mutation/);
});
