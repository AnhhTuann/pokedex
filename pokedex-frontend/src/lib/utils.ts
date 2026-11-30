import { clsx, type ClassValue } from 'clsx';

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

/**
 * Formats a species ID into a 4-digit string prefixed with '#'
 * e.g., 6 -> "#0006", 25 -> "#0025"
 */
export function formatSpeciesId(speciesId?: number | null): string {
  if (speciesId === undefined || speciesId === null) return "";
  return `#${speciesId.toString().padStart(4, "0")}`;
}

const TYPE_PALETTE = {
  normal: { fill: '#6B6D74', ink: '#FFFFFF' },
  fire: { fill: '#C2412D', ink: '#FFFFFF' },
  water: { fill: '#2F6F9F', ink: '#FFFFFF' },
  electric: { fill: '#B8861E', ink: '#0F172A' },
  grass: { fill: '#387654', ink: '#FFFFFF' },
  ice: { fill: '#3A7E94', ink: '#FFFFFF' },
  fighting: { fill: '#96382E', ink: '#FFFFFF' },
  poison: { fill: '#6B3B82', ink: '#FFFFFF' },
  ground: { fill: '#8A653E', ink: '#FFFFFF' },
  flying: { fill: '#4D6D99', ink: '#FFFFFF' },
  psychic: { fill: '#9B456C', ink: '#FFFFFF' },
  bug: { fill: '#557A27', ink: '#FFFFFF' },
  rock: { fill: '#6E665A', ink: '#FFFFFF' },
  ghost: { fill: '#53476E', ink: '#FFFFFF' },
  dragon: { fill: '#4F4385', ink: '#FFFFFF' },
  dark: { fill: '#3F3C47', ink: '#FFFFFF' },
  steel: { fill: '#526071', ink: '#FFFFFF' },
  fairy: { fill: '#9E4D76', ink: '#FFFFFF' },
} as const;

export const TYPE_COLORS: Record<string, string> = Object.fromEntries(
  Object.entries(TYPE_PALETTE).map(([type, colors]) => [type, colors.fill]),
);

function getTypePalette(type?: string) {
  const key = type?.toLowerCase() as keyof typeof TYPE_PALETTE;
  return Object.hasOwn(TYPE_PALETTE, key) ? TYPE_PALETTE[key] : TYPE_PALETTE.normal;
}

export function getTypeBadgeColor(type?: string) {
  return getTypePalette(type).fill;
}

export function getTypeBadgeStyle(type?: string) {
  const { fill, ink } = getTypePalette(type);
  return { backgroundColor: fill, color: ink };
}

export function getTypeForeground(type?: string) {
  const { fill } = getTypePalette(type);
  return `light-dark(color-mix(in srgb, ${fill} 70%, #0F172A), color-mix(in srgb, ${fill} 50%, #F8FAFC))`;
}

export const STAT_COLORS = [
  'var(--chart-hp)',
  'var(--chart-attack)',
  'var(--chart-defense)',
  'var(--chart-special-attack)',
  'var(--chart-special-defense)',
  'var(--chart-speed)',
];

/**
 * Capitalizes a dash-separated slug (e.g. "leaf-green" -> "Leaf Green")
 */
export function capitalizeSlug(slug: string): string {
  if (!slug) return '';
  return slug
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

