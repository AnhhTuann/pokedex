import { isWalkthroughScope } from '../src/lib/walkthrough-scopes.js';
import { guideArtwork, guideEntityUrl, parseGuideEntity, type GuideEntity } from './walkthrough-entities.js';

type Chapter = { gameVersion: string; language: string; order: number; chapterTitle: string; description: string; content: string };
const escape = (value: string) => value.replace(/[&<>"']/g, character =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!);
function required(value: unknown, limit: number): string {
  if (typeof value !== 'string' || !value.trim() || value.length > limit) throw new Error('Missing or oversized chapter field');
  return value.trim();
}
function referenceLink(value: string): string {
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password) throw new Error('References require a public HTTPS URL');
  return '<li><a href="' + escape(url.href) + '">' + escape(url.hostname + url.pathname) + '</a></li>';
}

export function parseChapters(data: unknown, gameVersion: string, language: string, onEntity?: (entity: GuideEntity) => void): Chapter[] {
  if (!isWalkthroughScope(gameVersion) || !['vi', 'en'].includes(language) || !Array.isArray(data) || !data.length) throw new Error('Invalid import scope');
  const positions = new Set<number>();
  const titles = new Set<string>();
  return data.map(record => {
    if (!record || record.gameVersion !== gameVersion || record.language !== language ||
        !Number.isSafeInteger(record.order) || record.order < 1 || record.order > 2147483647 ||
        !Array.isArray(record.sections) || !record.sections.length || !Array.isArray(record.references) || !record.references.length) {
      throw new Error('Invalid chapter or scope');
    }
    const chapterTitle = required(record.chapterTitle, 200);
    const key = chapterTitle.toLowerCase();
    if (positions.has(record.order) || titles.has(key)) throw new Error('Duplicate chapter in import');
    positions.add(record.order);
    titles.add(key);
    const content = record.sections.map((section: { heading: unknown; text: unknown; entities?: unknown }) => {
      const body = '<h2>' + escape(required(section.heading, 200)) + '</h2><p>' +
        escape(required(section.text, 20000)).replace(/\r?\n/g, '<br>') + '</p>';
      if (section.entities === undefined) return body;
      if (!Array.isArray(section.entities) || section.entities.length > 30) throw new Error('Invalid guide entity list');
      const entities = section.entities.map(parseGuideEntity);
      entities.forEach(entity => onEntity?.(entity));
      const links = entities.map(entity => '<a href="' + escape(guideEntityUrl(entity, gameVersion)) + '">' + escape(entity.label) + '</a>');
      const images = entities.filter(entity => entity.artwork).map(entity =>
        '<img src="' + escape(guideArtwork(entity)) + '" alt="' + escape(entity.label) + '" width="128" height="128">');
      return body + images.join('') + (links.length ? '<p>' + links.join(' · ') + '</p>' : '');
    }).join('');
    const references = record.references.map((ref: unknown) => referenceLink(required(ref, 2000))).join('');
    return { gameVersion, language, order: Number(record.order), chapterTitle, description: required(record.description, 1000),
      content: content + (language === 'vi' ? '<h2>Nguồn tham khảo</h2>' : '<h2>References</h2>') + '<ul>' + references + '</ul>' };
  });
}

export function classifyChapter(chapter: Chapter, existing: readonly (Omit<Chapter, 'description'> & {description: string | null; coverImage?: string | null})[]) {
  const matches = existing.filter(row => row.gameVersion === chapter.gameVersion && row.language === chapter.language &&
    (row.order === chapter.order || row.chapterTitle.trim().toLowerCase() === chapter.chapterTitle.toLowerCase()));
  if (matches.length === 1 && matches[0].order === chapter.order && matches[0].chapterTitle === chapter.chapterTitle &&
    matches[0].description === chapter.description && matches[0].content === chapter.content && !matches[0].coverImage) return 'unchanged';
  if (matches.length || existing.some(row => row.gameVersion === chapter.gameVersion && row.language === chapter.language && row.order >= chapter.order)) return 'conflict';
  return 'append';
}
