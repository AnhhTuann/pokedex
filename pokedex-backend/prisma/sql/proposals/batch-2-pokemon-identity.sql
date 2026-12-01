-- Proposal for disposable PostgreSQL trials. No runtime or Prisma schema changes.
BEGIN;

CREATE TABLE "PokemonSourceIdentity" (
    "namespace" text NOT NULL CHECK ("namespace" IN ('pokemon', 'pokemon_form', 'species')),
    "externalId" integer NOT NULL CHECK ("externalId" > 0),
    "pokemonId" integer NOT NULL REFERENCES "Pokemon" ("id"),
    "referenceRevision" text NOT NULL CHECK ("referenceRevision" ~ '^[0-9a-f]{40}$'),
    PRIMARY KEY ("namespace", "externalId")
);

CREATE INDEX "PokemonSourceIdentity_pokemonId_idx" ON "PokemonSourceIdentity" ("pokemonId");

CREATE TABLE "PokemonLegacyAlias" (
    "legacyPokemonId" integer PRIMARY KEY REFERENCES "Pokemon" ("id"),
    "canonicalPokemonId" integer NOT NULL REFERENCES "Pokemon" ("id"),
    CHECK ("legacyPokemonId" <> "canonicalPokemonId")
);

CREATE INDEX "PokemonLegacyAlias_canonicalPokemonId_idx" ON "PokemonLegacyAlias" ("canonicalPokemonId");

COMMIT;
