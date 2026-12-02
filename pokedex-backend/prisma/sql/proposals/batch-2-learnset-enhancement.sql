BEGIN;
ALTER TABLE "PokemonVersionedMove" ADD COLUMN IF NOT EXISTS "enhancementLevel" integer
  CHECK ("enhancementLevel" >= 0);
CREATE INDEX IF NOT EXISTS "PokemonVersionedMove_versionGroup_idx" ON "PokemonVersionedMove" ("versionGroup");
COMMIT;
