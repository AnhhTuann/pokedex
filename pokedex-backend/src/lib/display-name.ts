// Query spelling normalization stays separate from the canonical names returned by the API.
export function normalizeCatalogSearch(value: string): string {
  return value.toLowerCase().trim()
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/♀/g, '-f')
    .replace(/♂/g, '-m')
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
