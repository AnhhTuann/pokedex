BEGIN;
CREATE TABLE "MoveVersionProperties" (
  "moveId" integer NOT NULL REFERENCES "Move" ("id"),
  "versionGroup" text NOT NULL,
  properties jsonb NOT NULL CHECK (jsonb_typeof(properties) = 'object'),
  "referenceRevision" text NOT NULL CHECK ("referenceRevision" ~ '^[0-9a-f]{40}$'),
  PRIMARY KEY ("moveId", "versionGroup")
);
COMMIT;
