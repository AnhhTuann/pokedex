BEGIN;
CREATE TABLE "SpecialMoveReference" (
  "sourceId" integer PRIMARY KEY CHECK ("sourceId" > 0),
  name text NOT NULL UNIQUE,
  classification text NOT NULL,
  "referenceRevision" text NOT NULL CHECK ("referenceRevision" ~ '^[0-9a-f]{40}$')
);
COMMIT;
