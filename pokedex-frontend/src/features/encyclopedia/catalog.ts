export const catalogLimit = 10_000;

export const generationOptions = (first = 1) => Array.from({ length: 10 - first }, (_, index) => index + first);

export function catalogSearch(value: string) {
  return value.trim().toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/[-\s]+/g, '-');
}

export function cleanText(value?: string | null) {
  return value?.replace(/\f/g, '\n').trim() || undefined;
}

export type MoveSort = 'name' | 'power' | 'accuracy' | 'pp';

export function sortMoveCatalog<T extends { name: string; power?: number | null; accuracy?: number | null; pp?: number | null }>(rows: T[], sort: MoveSort) {
  return [...rows].sort((a, b) => {
    if (sort !== 'name') {
      const left = a[sort] ?? -Infinity;
      const right = b[sort] ?? -Infinity;
      if (left !== right) return right - left;
    }
    return a.name.localeCompare(b.name);
  });
}
