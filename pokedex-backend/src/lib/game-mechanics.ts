const noHeldItems = new Set(['red-blue', 'yellow', 'red-green-japan', 'blue-japan', 'lets-go-pikachu-lets-go-eevee', 'legends-arceus']);
const noAbilities = new Set([...noHeldItems, 'gold-silver', 'crystal', 'legends-za', 'mega-dimension']);
const unverifiedRules = new Set(['champions']);

export function abilityMechanics(group: string) {
  return noAbilities.has(group) ? 'unsupported' : unverifiedRules.has(group) ? 'unknown' : 'supported';
}

export function heldItemMechanics(group: string) {
  return noHeldItems.has(group) ? 'unsupported' : 'unknown';
}
