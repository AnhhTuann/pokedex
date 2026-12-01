-- Rollback for a disposable trial before any downstream dependency is added.
BEGIN;
DROP TABLE "PokemonLegacyAlias";
DROP TABLE "PokemonSourceIdentity";
COMMIT;
