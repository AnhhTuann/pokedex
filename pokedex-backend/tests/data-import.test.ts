import assert from 'node:assert/strict';
import test from 'node:test';
import { requireDisposableDatabase } from '../scripts/data-safety.js';
import { classifyChapter, parseChapters } from '../scripts/walkthrough-import-core.js';
import { walkthroughDlcScopes } from '../src/lib/walkthrough-scopes.js';

const entry = {
  gameVersion: 'firered', language: 'vi', order: 2, chapterTitle: 'Chương 2', description: 'Tóm tắt',
  sections: [{heading: 'Objetives & tips', text: '<img src=x onerror=alert(1)>'}],
  references: ['https://www.pokemon.com/?first=1&second=2'],
};
test('write guard rejects production, lookalike hosts and query overrides', () => {
  assert.equal(requireDisposableDatabase('postgres://127.0.0.1:5477/pokedex_security_test'), '127.0.0.1:5477/pokedex_security_test');
  for (const url of ['postgres://localhost/pokedex', 'postgres://localhost.example.com/pokedex_security_test',
    'postgres://localhost/pokedex_security_test?schema=other', 'http://localhost/pokedex_security_test']) {
    assert.throws(() => requireDisposableDatabase(url));
  }
});
test('walkthrough validates game and language, rejects duplicate order and escapes raw HTML', () => {
  const [chapter] = parseChapters([entry], 'firered', 'vi');
  assert.match(chapter.content, /&lt;img/);
  assert.match(chapter.content, /first=1&amp;second=2/);
  assert.doesNotMatch(chapter.content, /<img/);
  assert.throws(() => parseChapters([entry], 'firered', 'en'));
  assert.throws(() => parseChapters([entry, entry], 'firered', 'vi'));
  assert.throws(() => parseChapters([{...entry, references: ['javascript:alert(1)']}], 'firered', 'vi'));
});
test('walkthrough repeat is idempotent and protects edited or conflicting content', () => {
  const [chapter] = parseChapters([entry], 'firered', 'vi');
  assert.equal(classifyChapter(chapter, []), 'append');
  assert.equal(classifyChapter(chapter, [chapter]), 'unchanged');
  assert.equal(classifyChapter(chapter, [{...chapter, content: 'Admin edit'}]), 'conflict');
  assert.equal(classifyChapter(chapter, [{...chapter, chapterTitle: 'Different title'}]), 'conflict');
  assert.equal(classifyChapter(chapter, [{...chapter, order: 3}]), 'conflict');
  assert.equal(classifyChapter(chapter, [{...chapter, language: 'en'}]), 'append');
});

test('walkthrough emits safe entity links and verified artwork through standard HTML', () => {
  const section = {
    ...entry.sections[0],
    entities: [
      { kind: 'pokemon', id: 95, key: 'onix', label: 'Onix <Rock>', artwork: true },
      { kind: 'location', key: 'viridian-forest-area', label: 'Viridian Forest' },
    ],
  };
  const seen: unknown[] = [];
  const [chapter] = parseChapters([{ ...entry, sections: [section] }], 'firered', 'vi', entity => seen.push(entity));
  assert.equal(seen.length, 2);
  assert.match(chapter.content, /href="\/\?pokemon=95">Onix &lt;Rock&gt;/);
  assert.match(chapter.content, /href="\/locations\?version=firered&amp;q=viridian-forest-area"/);
  assert.match(chapter.content, /src="\/images\/pokemon\/normal\/onix.webp"/);
  const wrong = { ...section.entities[0], key: '../onix' };
  assert.throws(() => parseChapters([{ ...entry, sections: [{ ...section, entities: [wrong] }] }], 'firered', 'vi'));
});

test('DLC scopes retain distinct article identities and use applicable catalog versions in location links', () => {
  assert.equal(walkthroughDlcScopes.length, 6);
  for (const { name } of walkthroughDlcScopes) {
    const [chapter] = parseChapters([{ ...entry, gameVersion: name }], name, 'vi');
    assert.equal(chapter.gameVersion, name);
  }
  const gameVersion = 'sword-shield-isle-of-armor';
  const location = { kind: 'location', key: 'fields-of-honor-area', label: 'Fields of Honor' };
  const draftWithLocation = (version?: string) => ({ ...entry, gameVersion, sections: [
    { ...entry.sections[0], entities: [{ ...location, version }] },
  ] });
  assert.match(parseChapters([draftWithLocation()], gameVersion, 'vi')[0].content, /version=sword&amp;q=fields-of-honor-area/);
  assert.match(parseChapters([draftWithLocation('shield')], gameVersion, 'vi')[0].content, /version=shield&amp;q=fields-of-honor-area/);
  assert.throws(() => parseChapters([draftWithLocation('violet')], gameVersion, 'vi'), /does not apply/);
  assert.throws(() => parseChapters([{ ...entry, gameVersion: 'some-dlc' }], 'some-dlc', 'vi'), /Invalid import scope/);
});
