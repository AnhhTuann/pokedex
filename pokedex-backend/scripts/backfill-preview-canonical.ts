import 'dotenv/config';
import { Prisma, PrismaClient } from '@prisma/client';
import { readFile } from 'node:fs/promises';
import { isDeepStrictEqual } from 'node:util';
import { requireReviewedPlan } from './data-safety.js';
import { inspectIdentityRepair, referenceRevision } from './identity-repair-core.js';
import type { AbilityLink } from './ability-repair-core.js';

const prisma = new PrismaClient();

async function main() {
  const [identityFile, identitySha, abilityFile, abilitySha] = process.argv.slice(2);
  if (!identityFile || !identitySha || !abilityFile || !abilitySha) throw new Error('Pass both reviewed plans and SHA-256 digests');
  const identityDocument = await readFile(identityFile, 'utf8');
  const abilityDocument = await readFile(abilityFile, 'utf8');
  const identity = JSON.parse(identityDocument);
  const ability = JSON.parse(abilityDocument) as { target: string; kind: string; revision: string; links: AbilityLink[] };
  requireReviewedPlan(identityDocument, identitySha, identity.target);
  requireReviewedPlan(abilityDocument, abilitySha, ability.target);
  if (identity.kind !== 'batch-2-identity-repair' || identity.referenceRevision !== referenceRevision ||
      ability.kind !== 'ability-gaps' || ability.revision !== referenceRevision || !Array.isArray(ability.links)) {
    throw new Error('Expected reviewed identity and ability plans for this snapshot');
  }

  const result = await prisma.$transaction(async tx => {
    const current = await inspectIdentityRepair(tx);
    if (!isDeepStrictEqual(current.crosswalkProposal, identity.changes.crosswalkProposal)) throw new Error('Canonical mapping differs from plan');
    let aliases = 0;
    let crosswalks = 0;
    let assignments = 0;
    for (const row of current.crosswalkProposal) {
      aliases += await tx.$executeRaw`
        INSERT INTO "PokemonLegacyAlias" ("legacyPokemonId", "canonicalPokemonId")
        VALUES (${row.legacyLocalId}, ${row.canonicalLocalId}) ON CONFLICT DO NOTHING
      `;
      const [stored] = await tx.$queryRaw<{ canonicalPokemonId: number }[]>`
        SELECT "canonicalPokemonId" FROM "PokemonLegacyAlias" WHERE "legacyPokemonId" = ${row.legacyLocalId}
      `;
      if (stored?.canonicalPokemonId !== row.canonicalLocalId) throw new Error('Conflicting legacy alias');
      for (const [namespace, id] of [['pokemon', row.sourceId], ['pokemon_form', row.sourceFormId]] as const) {
        crosswalks += await tx.$executeRaw`
          INSERT INTO "PokemonSourceIdentity" ("namespace", "externalId", "pokemonId", "referenceRevision")
          VALUES (${namespace}, ${id}, ${row.canonicalLocalId}, ${referenceRevision}) ON CONFLICT DO NOTHING
        `;
        const [mapping] = await tx.$queryRaw<{ pokemonId: number; referenceRevision: string }[]>`
          SELECT "pokemonId", "referenceRevision" FROM "PokemonSourceIdentity" WHERE "namespace" = ${namespace} AND "externalId" = ${id}
        `;
        if (mapping?.pokemonId !== row.canonicalLocalId || mapping.referenceRevision !== referenceRevision) {
          throw new Error('Conflicting canonical source mapping');
        }
      }
    }
    for (const row of ability.links) {
      const pokemon = await tx.pokemon.findUnique({ where: { id: row.id }, include: { abilities: true } });
      if (!pokemon || pokemon.name !== row.name || pokemon.pokedexNumber !== row.pokedexNumber || pokemon.speciesId !== row.speciesId) {
        throw new Error('Assignment Pokémon identity differs');
      }
      for (const assignment of row.assignments) {
        const linked = pokemon.abilities.find(record => record.name === assignment.name);
        if (!linked) throw new Error('Apply the reviewed Ability membership plan first');
        assignments += await tx.$executeRaw`
          INSERT INTO "PokemonAbilityAssignment"
            ("pokemonId", "abilityId", "slot", "hidden", "sourceAbilityId", "referenceRevision")
          VALUES (${row.id}, ${linked.id}, ${assignment.slot}, ${assignment.hidden}, ${assignment.sourceId}, ${referenceRevision})
          ON CONFLICT ("pokemonId", "slot") WHERE "versionGroupId" IS NULL DO NOTHING
        `;
        const [stored] = await tx.$queryRaw<{ abilityId: number; hidden: boolean; sourceAbilityId: number; referenceRevision: string }[]>`
          SELECT "abilityId", "hidden", "sourceAbilityId", "referenceRevision" FROM "PokemonAbilityAssignment"
          WHERE "pokemonId" = ${row.id} AND "slot" = ${assignment.slot} AND "versionGroupId" IS NULL
        `;
        if (stored?.abilityId !== linked.id || stored.hidden !== assignment.hidden ||
            stored.sourceAbilityId !== assignment.sourceId || stored.referenceRevision !== referenceRevision) {
          throw new Error('Conflicting Ability assignment');
        }
      }
    }
    return { aliases, crosswalks, assignments };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 60000 });
  console.log(JSON.stringify(result));
}

main().catch(error => {
  console.error(error instanceof Prisma.PrismaClientKnownRequestError ? error.code : error.message);
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
