import DOMPurify from 'dompurify';
import { assetUrl } from '../../lib/apiConfig';
import { guideText, safeGuideUrl, type GuideLanguage } from './guideData';

export interface GuideHeading { id: string; text: string; level: number }

// Decode only entity tokens. Callers consume this as text, never as raw markup.
export function guidePlainText(value: string) {
  const decoder = document.createElement('textarea');
  let result = value;
  for (let pass = 0; pass < 2; pass++) {
    result = result.replace(/&(?:#[0-9]{1,7}|#x[\da-f]{1,6}|[a-z][a-z\d]{1,30});/gi, entity => {
      decoder.innerHTML = entity;
      return decoder.value;
    });
  }
  return result;
}

function cleanFragment(content: string) {
  const fragment = DOMPurify.sanitize(content, {
    RETURN_DOM_FRAGMENT: true,
    USE_PROFILES: { html: true },
    FORBID_TAGS: ['style', 'form', 'iframe', 'input', 'button', 'video', 'audio'],
    FORBID_ATTR: ['style', 'srcset'],
    ADD_ATTR: ['colwidth', 'target'],
  });
  fragment.querySelectorAll('img').forEach(image => {
    const url = safeGuideUrl(image.getAttribute('src'), 'image');
    if (url) image.setAttribute('src', url);
    else image.remove();
  });
  fragment.querySelectorAll('a').forEach(link => {
    const url = safeGuideUrl(link.getAttribute('href'), 'link');
    if (url) link.setAttribute('href', url);
    else link.removeAttribute('href');
    if (link.getAttribute('target') === '_blank') link.setAttribute('rel', 'noopener noreferrer');
    else link.removeAttribute('target');
  });
  return fragment;
}

const asHtml = (fragment: DocumentFragment) => {
  const container = document.createElement('div');
  container.append(fragment);
  return container.innerHTML;
};

export const sanitizeGuideHtml = (content: string) => asHtml(cleanFragment(content));

export function prepareGuide(content: string, prefix: string, language: GuideLanguage, title?: string) {
  const fragment = cleanFragment(content);
  const labels = guideText[language];
  const firstElement = fragment.firstElementChild;
  if (title && firstElement?.matches('h1:not([id]), h2:not([id])') &&
      guidePlainText(firstElement.textContent ?? '').trim() === guidePlainText(title).trim()) {
    firstElement.remove();
  }
  const byOldId = new Map<string, string>();
  let section = 0;
  // Namespace existing IDs so article links cannot target application controls.
  fragment.querySelectorAll<HTMLElement>('[id]').forEach(element => {
    const oldId = element.id;
    const newId = `${prefix}-anchor-${++section}`;
    if (!byOldId.has(oldId)) byOldId.set(oldId, newId);
    element.id = newId;
  });
  const headings = [...fragment.querySelectorAll<HTMLElement>('h1,h2,h3,h4,h5,h6')].flatMap(heading => {
    const nodes = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
    for (let node = nodes.nextNode(); node; node = nodes.nextNode()) {
      node.nodeValue = guidePlainText(node.nodeValue ?? '');
    }
    const text = heading.textContent?.trim();
    if (!text) return [];
    heading.id ||= `${prefix}-section-${++section}`;
    heading.tabIndex = -1;
    return [{ id: heading.id, text, level: Number(heading.tagName[1]) }];
  });
  fragment.querySelectorAll('a[href^="#"]').forEach(anchor => {
    const target = byOldId.get(anchor.getAttribute('href')?.slice(1) ?? '');
    if (target) anchor.setAttribute('href', `#${target}`);
  });
  fragment.querySelectorAll('img').forEach(image => {
    image.src = assetUrl(image.getAttribute('src'));
    image.loading = 'lazy';
    image.decoding = 'async';
    image.alt ||= '';
  });
  fragment.querySelectorAll('table').forEach(table => {
    const region = document.createElement('div');
    region.dataset.guideTable = '';
    region.tabIndex = 0;
    region.setAttribute('role', 'region');
    region.setAttribute('aria-label', table.caption?.textContent || labels.table);
    table.replaceWith(region);
    region.append(table);
    table.querySelectorAll('thead th, tr:first-child th').forEach(cell => { if (!cell.hasAttribute('scope')) cell.setAttribute('scope', 'col'); });
  });
  // Existing guide articles already use conventional blockquotes for tips and battles.
  fragment.querySelectorAll('blockquote').forEach(quote => {
    const text = (quote.textContent ?? '').trim();
    const kind = /^(?:warning|cảnh báo)\s*[:：]/i.test(text) ? 'warning'
      : /^(?:tip|trainer tip|mẹo)\s*[:：]/i.test(text) ? 'tip'
      : /^(?:important|note|lưu ý|ghi chú)\s*[:：]/i.test(text) ? 'note'
      : /^(?:gym battle|rival battle|battle tactics|trận (?:đấu|chiến) với)\b/i.test(text) ? 'battle'
      : /^(?:rewards?|phần thưởng)\s*[:：]/i.test(text) ? 'reward' : '';
    if (kind) quote.dataset.guideCallout = kind;
  });
  return { html: asHtml(fragment), headings };
}
