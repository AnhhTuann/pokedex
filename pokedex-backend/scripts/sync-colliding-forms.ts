import 'dotenv/config';
import { Prisma, PrismaClient } from '@prisma/client';
import { readFile } from 'node:fs/promises';
import { isDeepStrictEqual } from 'node:util';
import { databaseTarget, requireReviewedPlan, writePlan } from './data-safety.js';
import { referenceRevision } from './identity-repair-core.js';

const sprite = 'https://raw.githubusercontent.com/PokeAPI/sprites/97d1af6e69e0ca7b988526c1722d4e7f63ab5790/sprites/pokemon/other/official-artwork/';
const kind = 'colliding-pokemon-forms-v1';
const forms = [
  {
    sourceId: 10154, formId: 10313, publicId: 20010154, speciesId: 777, parent: 'togedemaru',
    name: 'togedemaru-totem', generation: 7, versions: ['ultra-moon'], types: ['electric', 'steel'],
    height: 6, weight: 130, baseExperience: 152,
    stats: { hp: 65, attack: 98, defense: 63, specialAttack: 40, specialDefense: 73, speed: 96 },
  },
  {
    sourceId: 10160, formId: 10319, publicId: 20010160, speciesId: 25, parent: 'pikachu',
    name: 'pikachu-world-cap', generation: 8, versions: ['sword', 'shield'], types: ['electric'],
    height: 4, weight: 60, baseExperience: 112,
    stats: { hp: 35, attack: 55, defense: 40, specialAttack: 50, specialDefense: 50, speed: 90 },
  },
];

const prisma = new PrismaClient();

async function importForms(tx: Prisma.TransactionClient) {
  let pokemonCreated = 0;
  let varietiesCreated = 0;
  let mappingsCreated = 0;
  for (const form of forms) {
    const parent = await tx.pokemon.findUnique({ where: { pokedexNumber: form.speciesId } });
    if (!parent?.isDefault || parent.name !== form.parent) throw new Error('Unexpected base species identity');
    const rows = await tx.pokemon.findMany({ where: { OR: [{ pokedexNumber: form.publicId }, { name: form.name }] } });
    const current = rows[0];
    if (rows.length > 1 || current && (current.pokedexNumber !== form.publicId || current.name !== form.name ||
        current.speciesId !== form.speciesId || current.isDefault)) throw new Error('Public Pokémon identity conflict');
    const imageUrl = sprite + form.sourceId + '.png';
    const pokemon = current ?? await tx.pokemon.create({ data: {
      name: form.name, pokedexNumber: form.publicId, speciesId: form.speciesId, generation: form.generation,
      height: form.height, weight: form.weight, baseExperience: form.baseExperience,
      ...form.stats, isDefault: false, gameVersions: form.versions, altFormAvailableIn: form.versions,
      regionalDexes: parent.regionalDexes, imageUrl, types: { connect: form.types.map(name => ({ name })) },
    } });
    pokemonCreated += current ? 0 : 1;
    const varieties = await tx.pokemonVariety.findMany({
      where: { OR: [{ id: form.publicId }, { name: form.name }] },
    });
    if (varieties.length) {
      const [variant] = varieties;
      if (varieties.length !== 1 || variant.id !== form.publicId || variant.name !== form.name ||
          variant.pokemonId !== form.speciesId || !variant.isAlternative || variant.isMega) throw new Error('Variety identity conflict');
    } else {
      await tx.pokemonVariety.create({ data: {
        id: form.publicId, pokemonId: form.speciesId, name: form.name, types: form.types,
        imageUrl, isAlternative: true,
      } });
      varietiesCreated++;
    }

    for (const [namespace, externalId] of [['pokemon', form.sourceId], ['pokemon_form', form.formId]] as const) {
      mappingsCreated += await tx.$executeRaw`
        INSERT INTO "PokemonSourceIdentity" ("namespace", "externalId", "pokemonId", "referenceRevision")
        VALUES (${namespace}, ${externalId}, ${pokemon.id}, ${referenceRevision}) ON CONFLICT DO NOTHING
      `;
      const [mapping] = await tx.$queryRaw<{ pokemonId: number }[]>`
        SELECT "pokemonId" FROM "PokemonSourceIdentity" WHERE "namespace" = ${namespace} AND "externalId" = ${externalId}
      `;
      if (mapping?.pokemonId !== pokemon.id) throw new Error('External identity is already assigned');
    }
  }
  return { pokemonCreated, varietiesCreated, mappingsCreated };
}

async function main() {
  const [mode, file, digest] = process.argv.slice(2);
  if (mode === '--dry-run' && file && !digest) {
    const existing = await prisma.$transaction(async tx => {
      await tx.$executeRaw`SET TRANSACTION READ ONLY`;
      return tx.pokemon.findMany({
        where: { OR: [{ name: { in: forms.map(form => form.name) } }, {
          pokedexNumber: { in: forms.flatMap(form => [form.publicId, form.sourceId]) },
        }] },
        orderBy: { id: 'asc' },
        select: { id: true, pokedexNumber: true, name: true, speciesId: true },
      });
    });
    await writePlan(file, { kind, target: databaseTarget(), referenceRevision, forms, existing, sprite });
    return;
  }
  if (mode === '--apply' && file && digest) {
    const raw = await readFile(file, 'utf8');
    const plan = JSON.parse(raw);
    requireReviewedPlan(raw, digest, plan.target);
    if (plan.kind !== kind || plan.referenceRevision !== referenceRevision ||
        !isDeepStrictEqual(plan.forms, forms) || plan.sprite !== sprite) throw new Error('Unexpected form plan');
    const result = await prisma.$transaction(importForms, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    console.log(JSON.stringify(result));
    return;
  }
  throw new Error('Pass --dry-run <file> or --apply <file> <sha256>');
}

main().catch(error => {
  console.error(error instanceof Prisma.PrismaClientKnownRequestError ? error.code : error.message);
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
