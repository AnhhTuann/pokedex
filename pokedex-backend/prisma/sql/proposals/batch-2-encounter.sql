BEGIN;
CREATE TABLE "VersionedEncounter" (
  "referenceRevision" text NOT NULL CHECK ("referenceRevision" ~ '^[0-9a-f]{40}$'),
  "sourceId" integer NOT NULL,
  "sourcePokemonId" integer NOT NULL,
  "pokemonId" integer NOT NULL REFERENCES "Pokemon" ("id"),
  "versionName" text NOT NULL,
  "region" text,
  "location" text NOT NULL,
  "locationName" text NOT NULL,
  "sourceAreaId" integer NOT NULL,
  "method" text NOT NULL,
  "minLevel" integer NOT NULL CHECK ("minLevel" BETWEEN 1 AND 100),
  "maxLevel" integer NOT NULL CHECK ("maxLevel" BETWEEN "minLevel" AND 100),
  "chance" integer NOT NULL CHECK ("chance" BETWEEN 0 AND 100),
  "conditions" text[] NOT NULL,
  "sourceSlotId" integer NOT NULL,
  "sourceSlot" integer,
  "planSha256" text NOT NULL CHECK ("planSha256" ~ '^[0-9a-f]{64}$'),
  PRIMARY KEY ("referenceRevision", "sourceId")
);
CREATE INDEX ON "VersionedEncounter" ("versionName", "locationName", "pokemonId");
CREATE INDEX ON "VersionedEncounter" ("pokemonId", "versionName", "locationName");
CREATE VIEW "EncounterCatalog" AS
  SELECT -e."sourceId" AS id, p."pokedexNumber" AS "pokemonId", e."locationName", e."versionName",
    e.method, e."minLevel", e."maxLevel", e.chance, e.region, e.location, e.conditions,
    e."sourceId", e."sourceAreaId", e."sourceSlotId", e."sourceSlot", e."referenceRevision"
  FROM "VersionedEncounter" e JOIN "Pokemon" p ON p.id = e."pokemonId"
  UNION ALL
  SELECT l.id, l."pokemonId", l."locationName", l."versionName",
    l.method, l."minLevel", l."maxLevel", CASE WHEN l.method IS NOT NULL THEN l.chance END,
    NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL
  FROM "Encounter" l
  WHERE NOT EXISTS (
    SELECT 1 FROM "VersionedEncounter" e JOIN "Pokemon" p ON p.id = e."pokemonId"
    WHERE p."pokedexNumber" = l."pokemonId" AND e."locationName" = l."locationName"
      AND e."versionName" = l."versionName"
  );
COMMIT;
