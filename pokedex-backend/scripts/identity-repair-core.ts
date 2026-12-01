import { Prisma } from '@prisma/client';

export const referenceRevision = 'de6760be38b60a3024f1d9054330ff265f0dc619';
export const megaIdentities = [
  { localId: 53, legacyId: 10160, speciesId: 160, name: 'Feraligatr-Mega', oldParent: 25, canonicalLocalId: 250, sourceId: 10283, sourceFormId: 10508 },
  { localId: 1024, legacyId: 10154, speciesId: 154, name: 'Meganium-Mega', oldParent: 777, canonicalLocalId: 242, sourceId: 10282, sourceFormId: 10507 },
  { localId: 1352, legacyId: 10500, speciesId: 500, name: 'Emboar-Mega', oldParent: 500, canonicalLocalId: 657, sourceId: 10286, sourceFormId: 10511 },
] as const;
const baseIdentities = [
  { pokedexNumber: 25, name: 'pikachu' },
  { pokedexNumber: 154, name: 'meganium' },
  { pokedexNumber: 160, name: 'feraligatr' },
  { pokedexNumber: 489, name: 'phione' },
  { pokedexNumber: 490, name: 'manaphy' },
  { pokedexNumber: 500, name: 'emboar' },
  { pokedexNumber: 777, name: 'togedemaru' },
];
const invalidEdge = { id: 262, fromPokemonId: 489, toPokemonId: 490 };

export async function inspectIdentityRepair(tx: Prisma.TransactionClient) {
  const bases = await tx.pokemon.findMany({
    where: { pokedexNumber: { in: baseIdentities.map(row => row.pokedexNumber) } },
    select: { id: true, name: true, isDefault: true, speciesId: true, pokedexNumber: true },
    orderBy: { id: 'asc' },
  });
  for (const expected of baseIdentities) {
    const row = bases.find(base => base.pokedexNumber === expected.pokedexNumber);
    if (!row?.isDefault || row.name !== expected.name ||
        (row.speciesId !== null && row.speciesId !== expected.pokedexNumber)) {
      throw new Error('Unexpected base Pokémon identity at ' + expected.pokedexNumber);
    }
  }

  const pokemon = await tx.pokemon.findMany({
    where: { OR: [
      { id: { in: megaIdentities.map(row => row.localId) } },
      { pokedexNumber: { in: megaIdentities.map(row => row.sourceId) } },
    ] },
    select: {
      id: true, pokedexNumber: true, speciesId: true, name: true, imageUrl: true, shinyImageUrl: true,
      _count: { select: { teamSlots: true, userPokemons: true, moves: true, encounters: true,
        dexEntries: true, abilities: true, evolvesFrom: true, evolvesTo: true } },
    },
    orderBy: { id: 'asc' },
  });
  if (pokemon.length !== 2 * megaIdentities.length) throw new Error('Missing Mega or conflicting source ID in Pokémon');

  const varieties = await tx.pokemonVariety.findMany({
    where: { id: { in: megaIdentities.flatMap(row => [row.legacyId, row.sourceId]) } },
    orderBy: { id: 'asc' },
  });
  if (varieties.length !== 2 * megaIdentities.length) throw new Error('Missing Mega or conflicting source ID in varieties');

  const varietyChanges = [];
  for (const expected of megaIdentities) {
    const row = pokemon.find(entry => entry.id === expected.localId);
    const variety = varieties.find(entry => entry.id === expected.legacyId);
    const canonical = pokemon.find(entry => entry.pokedexNumber === expected.sourceId);
    const canonicalVariety = varieties.find(entry => entry.id === expected.sourceId);
    const sourceSlug = expected.name.toLowerCase();
    if (canonical?.id !== expected.canonicalLocalId || canonical.name !== sourceSlug ||
        canonical.speciesId !== expected.speciesId || !canonicalVariety?.isMega ||
        canonicalVariety.name !== sourceSlug || canonicalVariety.pokemonId !== expected.speciesId) {
      throw new Error('Unexpected canonical identity at ' + expected.sourceId);
    }
    if (!row || row.pokedexNumber !== expected.legacyId || row.speciesId !== expected.speciesId ||
        row.name !== expected.name || !variety?.isMega || variety.name !== expected.name ||
        (variety.pokemonId !== expected.oldParent && variety.pokemonId !== expected.speciesId)) {
      throw new Error('Unexpected Mega identity or variety parent at ' + expected.legacyId);
    }
    if (variety.pokemonId !== expected.speciesId) {
      varietyChanges.push({ id: variety.id, name: variety.name, before: variety.pokemonId, after: expected.speciesId });
    }
  }

  const edges = await tx.evolution.findMany({
    where: { OR: [{ id: invalidEdge.id }, { fromPokemonId: 489, toPokemonId: 490 }] },
  });
  if (edges.some(edge => edge.id !== invalidEdge.id || edge.fromPokemonId !== 489 || edge.toPokemonId !== 490)) {
    throw new Error('Unexpected identity for the Phione evolution edge');
  }

  return {
    bases, pokemon, varieties, varietyChanges,
    evolutionRemoval: edges[0] ?? null,
    crosswalkProposal: megaIdentities.map(({ localId, legacyId, canonicalLocalId, sourceId, sourceFormId }) =>
      ({ legacyLocalId: localId, legacyId, canonicalLocalId, sourceId, sourceFormId })),
  };
}

export async function repairIdentities(tx: Prisma.TransactionClient, reviewed: unknown) {
  const current = await inspectIdentityRepair(tx);
  if (JSON.stringify(current) !== JSON.stringify(reviewed)) {
    throw new Error('Identity data changed since review. Generate a new plan.');
  }
  for (const change of current.varietyChanges) {
    await tx.pokemonVariety.update({
      where: { id: change.id, pokemonId: change.before, name: change.name },
      data: { pokemonId: change.after },
    });
  }
  if (current.evolutionRemoval) {
    await tx.evolution.delete({ where: current.evolutionRemoval });
  }
  return { varietiesUpdated: current.varietyChanges.length, evolutionEdgesRemoved: Number(Boolean(current.evolutionRemoval)) };
}
