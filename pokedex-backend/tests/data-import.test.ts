import assert from 'node:assert/strict';
import test from 'node:test';
import { requireDisposableDatabase } from '../scripts/data-safety.js';
import { classifyChapter, parseChapters } from '../scripts/walkthrough-import-core.js';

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
