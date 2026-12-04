import sourceLabels from './catalogDisplayNames.json';

// English labels from the pinned PokéAPI catalog documented in DATA_SOURCES.md.
const labels: Record<keyof typeof sourceLabels, Record<string, string>> = sourceLabels;
export type DisplayNameKind = keyof typeof labels;

export function normalizeCatalogSearch(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/♀/g, '-f')
    .replace(/♂/g, '-m')
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function findLabel(kind: DisplayNameKind, slug: string): string | undefined {
  return Object.hasOwn(labels[kind], slug) ? labels[kind][slug] : undefined;
}

export function titleWords(value: string): string {
  return value.replaceAll('-', ' ').replace(/(^|\s)\p{L}/gu, letter => letter.toUpperCase());
}

export function pokemonDisplayName(name: string): string {
  const slug = normalizeCatalogSearch(name);
  return findLabel('pokemon', slug) ?? titleWords(name);
}

export function catalogDisplayName(name: string, kind?: DisplayNameKind): string {
  const slug = name.trim().toLowerCase();
  if (kind) return findLabel(kind, slug) ?? titleWords(name);
  for (const scope of Object.keys(labels) as DisplayNameKind[]) {
    const label = findLabel(scope, slug);
    if (label) return label;
  }
  return titleWords(name);
}

const searchAliases = new Map<string, string>();
const ambiguousAliases = new Set<string>();

for (const [slug, label] of Object.entries(labels.pokemon)) {
  const alias = normalizeCatalogSearch(label);
  const existing = searchAliases.get(alias);
  if (existing && existing !== slug) ambiguousAliases.add(alias);
  searchAliases.set(alias, slug);
}

export function pokemonSearchTerm(query: string): string {
  const slug = normalizeCatalogSearch(query);
  if (ambiguousAliases.has(slug) || findLabel('pokemon', slug)) return slug;
  return searchAliases.get(slug) ?? slug;
}

export function catalogSearchMatches(rawName: string, displayName: string, query: string): boolean {
  const normalized = normalizeCatalogSearch(query);
  if (!normalized) return true;
  return normalizeCatalogSearch(rawName).includes(normalized)
    || normalizeCatalogSearch(displayName).includes(normalized)
    || displayName.toLowerCase().includes(query.toLowerCase().trim());
}
