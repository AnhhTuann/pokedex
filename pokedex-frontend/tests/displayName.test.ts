import assert from 'node:assert/strict';
import test from 'node:test';
import { catalogDisplayName, catalogSearchMatches, pokemonDisplayName } from '../src/lib/displayName';

test('normalizes regional and battle form display names', () => {
  assert.equal(pokemonDisplayName('raticate-alola'), 'Alolan Raticate');
  assert.equal(pokemonDisplayName('diglett-alola'), 'Alolan Diglett');
  assert.equal(pokemonDisplayName('ponyta-galar'), 'Galarian Ponyta');
  assert.equal(pokemonDisplayName('zorua-hisui'), 'Hisuian Zorua');
  assert.equal(pokemonDisplayName('charizard-mega-x'), 'Mega Charizard X');
  assert.equal(pokemonDisplayName('pikachu-libre'), 'Pikachu Libre');
  assert.equal(pokemonDisplayName('giratina-origin'), 'Giratina (Origin Forme)');
});

test('preserves official hyphenated names', () => {
  assert.equal(pokemonDisplayName('ho-oh'), 'Ho-Oh');
  assert.equal(pokemonDisplayName('porygon-z'), 'Porygon-Z');
  assert.equal(pokemonDisplayName('jangmo-o'), 'Jangmo-o');
  assert.equal(catalogDisplayName('ho-oh'), 'Ho-Oh');
});

test('search accepts canonical slugs and normalized display names', () => {
  assert.equal(catalogSearchMatches('raticate-alola', pokemonDisplayName('raticate-alola'), 'Alolan Raticate'), true);
  assert.equal(catalogSearchMatches('charizard-mega-x', pokemonDisplayName('charizard-mega-x'), 'charizard-mega-x'), true);
  assert.equal(catalogSearchMatches('pikachu-libre', pokemonDisplayName('pikachu-libre'), 'Libre'), true);
  assert.equal(catalogSearchMatches('bulbasaur', 'Bulbasaur', 'charmander'), false);
});
