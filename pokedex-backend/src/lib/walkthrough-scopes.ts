const baseGames = new Set([
  'red', 'blue', 'green', 'blue-japan', 'yellow',
  'gold', 'silver', 'crystal',
  'ruby', 'sapphire', 'emerald', 'firered', 'leafgreen',
  'diamond', 'pearl', 'platinum', 'heartgold', 'soulsilver',
  'black', 'white', 'black-2', 'white-2',
  'x', 'y', 'omega-ruby', 'alpha-sapphire',
  'sun', 'moon', 'ultra-sun', 'ultra-moon', 'lets-go-pikachu', 'lets-go-eevee',
  'sword', 'shield', 'brilliant-diamond', 'shining-pearl', 'legends-arceus',
  'scarlet', 'violet', 'legends-za',
]);

export const walkthroughDlcScopes = [
  { name: 'sword-shield-isle-of-armor', label: 'The Isle of Armor', parentGames: ['sword', 'shield'], area: 'Isle of Armor' },
  { name: 'sword-shield-crown-tundra', label: 'The Crown Tundra', parentGames: ['sword', 'shield'], area: 'Crown Tundra' },
  { name: 'scarlet-violet-teal-mask', label: 'The Teal Mask', parentGames: ['scarlet', 'violet'], area: 'Kitakami' },
  { name: 'scarlet-violet-indigo-disk', label: 'The Indigo Disk', parentGames: ['scarlet', 'violet'], area: 'Blueberry Academy' },
  { name: 'scarlet-violet-mochi-mayhem', label: 'Mochi Mayhem', parentGames: ['scarlet', 'violet'], area: 'Kitakami' },
  { name: 'legends-za-mega-dimension', label: 'Mega Dimension', parentGames: ['legends-za'], area: 'Lumiose City' },
] as const;

export function isWalkthroughScope(scope: string): boolean {
  return baseGames.has(scope) || walkthroughDlcScopes.some(dlc => dlc.name === scope);
}

export function walkthroughVersions(scope: string): readonly string[] {
  if (scope === 'green') return ['green-japan'];
  return walkthroughDlcScopes.find(dlc => dlc.name === scope)?.parentGames ?? [scope];
}
