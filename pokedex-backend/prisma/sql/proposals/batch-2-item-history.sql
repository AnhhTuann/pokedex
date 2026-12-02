BEGIN;
CREATE TABLE "ItemVersionPrice" (
  "itemId" integer NOT NULL REFERENCES "Item" ("id"),
  "versionGroup" text NOT NULL,
  currency text NOT NULL,
  "purchasePrice" integer CHECK ("purchasePrice" >= 0),
  "sellPrice" integer CHECK ("sellPrice" >= 0),
  "purchaseState" text NOT NULL CHECK ("purchaseState" IN ('priced', 'not-listed')),
  "referenceRevision" text NOT NULL CHECK ("referenceRevision" ~ '^[0-9a-f]{40}$'),
  PRIMARY KEY ("itemId", "versionGroup", currency)
);
CREATE TABLE "ItemVersionHeldEvidence" (
  "itemId" integer NOT NULL REFERENCES "Item" ("id"),
  "versionName" text NOT NULL,
  "referenceRevision" text NOT NULL CHECK ("referenceRevision" ~ '^[0-9a-f]{40}$'),
  PRIMARY KEY ("itemId", "versionName")
);
COMMIT;
