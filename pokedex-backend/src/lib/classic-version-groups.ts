export const classicVersionGroups = {
  emerald: '6',
  'firered-leafgreen': '7',
  platinum: '9',
  'heartgold-soulsilver': '10',
} as const;

export type ClassicVersionGroup = keyof typeof classicVersionGroups;

const versions = new Map<string, ClassicVersionGroup>([
  ['emerald', 'emerald'],
  ['firered', 'firered-leafgreen'],
  ['leafgreen', 'firered-leafgreen'],
  ['platinum', 'platinum'],
  ['heartgold', 'heartgold-soulsilver'],
  ['soulsilver', 'heartgold-soulsilver'],
]);

export function getClassicVersionGroup(version: string) {
  return versions.get(version.toLowerCase());
}

export function isClassicVersionGroup(value: unknown): value is ClassicVersionGroup {
  return typeof value === 'string' && Object.hasOwn(classicVersionGroups, value);
}
