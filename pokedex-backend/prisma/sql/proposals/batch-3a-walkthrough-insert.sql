CREATE TABLE IF NOT EXISTS "WalkthroughInsertionReceipt" (
  "planSha256" text NOT NULL CHECK ("planSha256" ~ '^[a-f0-9]{64}$'),
  "position" integer NOT NULL CHECK ("position" > 0),
  "chapterId" integer NOT NULL UNIQUE,
  "rolledBack" boolean NOT NULL DEFAULT false,
  PRIMARY KEY ("planSha256", "position")
);
