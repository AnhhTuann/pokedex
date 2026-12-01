-- Rollback for a disposable trial before any downstream dependency is added.
BEGIN;
DROP TABLE "PokemonAbilityAssignment";
COMMIT;
