BEGIN;
CREATE TABLE "PokemonEvolutionCondition" (
  "sourceId" integer PRIMARY KEY CHECK ("sourceId" > 0),
  "fromPokemonId" integer NOT NULL REFERENCES "Pokemon" ("id"),
  "toPokemonId" integer NOT NULL REFERENCES "Pokemon" ("id"),
  "chainSourceId" integer NOT NULL CHECK ("chainSourceId" > 0),
  "sourceVersionGroup" text NOT NULL,
  "trigger" text NOT NULL,
  "criteria" jsonb NOT NULL CHECK (jsonb_typeof("criteria") = 'object'),
  "referenceRevision" text NOT NULL CHECK ("referenceRevision" ~ '^[0-9a-f]{40}$'),
  CHECK ("fromPokemonId" <> "toPokemonId")
);
CREATE INDEX "PokemonEvolutionCondition_chain_idx" ON "PokemonEvolutionCondition" ("chainSourceId");
CREATE INDEX "PokemonEvolutionCondition_from_idx" ON "PokemonEvolutionCondition" ("fromPokemonId");
CREATE INDEX "PokemonEvolutionCondition_to_idx" ON "PokemonEvolutionCondition" ("toPokemonId");
COMMIT;
