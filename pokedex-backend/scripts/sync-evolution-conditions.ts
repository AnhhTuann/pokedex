import 'dotenv/config';
import { Prisma, PrismaClient } from '@prisma/client';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { catalogRows } from './ability-repair-core.js';
import { databaseTarget, hash, requireReviewedPlan, writePlan } from './data-safety.js';
import { revision, snapshotHashes } from './move-sync-core.js';
import { itemSnapshotHashes } from './item-sync-core.js';

const kind = 'permanent-base-evolution-v1';
const hashes = {
  pokemon: 'eb8a7f59134bf3763a0f3072a7794cb097413e6f6027c380a92dd8d63082ab80',
  pokemon_evolution: 'a7a57fe79c076264e4895c889a736114ee57061d539ead236d8ab2e9ac3a5efa',
  pokemon_forms: '99bf8f7ad4dc1f2e291357a090cef6a575623ec3cbf9030d0e33656e6e608ae2',
  pokemon_species: 'e66e2eeb25fd3836b0ebab6bf87bbf01960aa3c0555e2bac495fa8393c5e0c45',
  evolution_triggers: 'fb4b055fdb022eab3110147de669ae243c5497559257ad1f370c929ab6309a8c',
  genders: '8073fb3647ff98f0c6349539f4232ee4b66c1a31b9540657f33cf10044032d68',
  locations: '2af5d6a1151d5ae402f9da1d5513bc1c7437795e69b140787c7aab3f6ed7eaa3',
  regions: 'dbd1ecc3f014b67c1a9452611fca5d13542ebc3524f3a4188b5a6cb1ca911d79',
  version_groups: snapshotHashes.version_groups, types: snapshotHashes.types,
  moves: snapshotHashes.moves, items: itemSnapshotHashes.items,
};
const keys = [
  'trigger_item_id','minimum_level','gender_id','location_id','held_item_id','time_of_day',
  'known_move_id','known_move_type_id','minimum_happiness','minimum_beauty','minimum_affection',
  'relative_physical_stats','party_species_id','party_type_id','trade_species_id','needs_overworld_rain',
  'turn_upside_down','needs_multiplayer','near_special_rock','region_id','required_pokemon_form_id',
  'evolved_pokemon_form_id','used_move_id','minimum_move_count','minimum_steps',
  'minimum_damage_taken','nature_bitmask','condition_expression','percentage_chance',
];
const booleanKeys = new Set(['needs_overworld_rain','turn_upside_down','needs_multiplayer','near_special_rock']);
type Row = {
  sourceId: number; fromPokemonId: number; toPokemonId: number;
  fromNumber: number; toNumber: number; fromName: string; toName: string;
  chainSourceId: number; sourceVersionGroup: string; trigger: string;
  criteria: Record<string, string | number | boolean | { id: number; name: string }>;
};

const prisma = new PrismaClient();
async function main() {
  const [mode, file, argument, scope] = process.argv.slice(2);
  if (!file || !argument) throw new Error('Pass mode, plan path and snapshot directory or SHA-256');
  if (mode === '--apply') {
    const document = await readFile(file, 'utf8');
    const plan = JSON.parse(document) as { kind: string; target: string; revision: string; rows: Row[] };
    requireReviewedPlan(document, argument, plan.target);
    if (plan.kind !== kind || plan.revision !== revision || !Array.isArray(plan.rows)) throw new Error('Unexpected evolution plan');
    const result = await prisma.$transaction(async tx => {
      const pokemon = new Map((await tx.pokemon.findMany({ select: { id: true, name: true, pokedexNumber: true } })).map(row => [row.id, row]));
      let inserted = 0;
      for (let offset = 0; offset < plan.rows.length; offset += 200) {
        const rows = plan.rows.slice(offset, offset + 200);
        const values = rows.map(row => {
          const from = pokemon.get(row.fromPokemonId);
          const to = pokemon.get(row.toPokemonId);
          if (!from || !to || from.name !== row.fromName || to.name !== row.toName ||
              from.pokedexNumber !== row.fromNumber || to.pokedexNumber !== row.toNumber) throw new Error('Evolution identity changed');
          return Prisma.sql`(${row.sourceId},${row.fromPokemonId},${row.toPokemonId},${row.chainSourceId},${row.sourceVersionGroup},${row.trigger},${JSON.stringify(row.criteria)}::jsonb,${revision})`;
        });
        inserted += await tx.$executeRaw`
          INSERT INTO "PokemonEvolutionCondition" ("sourceId","fromPokemonId","toPokemonId","chainSourceId","sourceVersionGroup","trigger","criteria","referenceRevision")
          VALUES ${Prisma.join(values)} ON CONFLICT DO NOTHING
        `;
        const matching = await tx.$queryRaw<{ count: number }[]>`
          SELECT count(*)::int AS count FROM "PokemonEvolutionCondition" stored
          WHERE (stored."sourceId",stored."fromPokemonId",stored."toPokemonId",stored."chainSourceId",stored."sourceVersionGroup",stored."trigger",stored."criteria",stored."referenceRevision")
            IN (${Prisma.join(values)})
        `;
        if (matching[0].count !== rows.length) throw new Error('Stored evolution conditions conflict with approved plan');
      }
      return { inserted, reviewed: plan.rows.length };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 60000 });
    console.log(JSON.stringify(result));
    return;
  }
  if (mode !== '--dry-run') throw new Error('Expected --dry-run or --apply');

  async function csv(name: keyof typeof hashes, header: string) {
    const document = await readFile(join(argument, name + '.csv'), 'utf8');
    if (hash(document) !== hashes[name]) throw new Error('Unexpected snapshot hash: ' + name);
    return catalogRows(document, header);
  }
  const [raw, species, triggers, genders, locations, regions, groups, types, moves, items, sourcePokemon, forms] = await Promise.all([
    csv('pokemon_evolution', 'id,evolved_species_id,evolution_trigger_id,version_group_id,is_default,' + keys.join(',')),
    csv('pokemon_species', 'id,identifier,generation_id,evolves_from_species_id,evolution_chain_id,color_id,shape_id,habitat_id,gender_rate,capture_rate,base_happiness,is_baby,hatch_counter,has_gender_differences,growth_rate_id,forms_switchable,is_legendary,is_mythical,order,conquest_order'),
    csv('evolution_triggers', 'id,identifier'), csv('genders', 'id,identifier'), csv('locations', 'id,region_id,identifier'),
    csv('regions', 'id,identifier'), csv('version_groups', 'id,identifier,generation_id,order'),
    csv('types', 'id,identifier,generation_id,damage_class_id'),
    csv('moves', 'id,identifier,generation_id,type_id,power,pp,accuracy,priority,target_id,damage_class_id,effect_id,effect_chance,contest_type_id,contest_effect_id,super_contest_effect_id'),
    csv('items', 'id,identifier,category_id,cost,fling_power,fling_effect_id'),
    csv('pokemon', 'id,identifier,species_id,height,weight,base_experience,order,is_default'),
    csv('pokemon_forms', 'id,identifier,form_identifier,pokemon_id,introduced_in_version_group_id,is_default,is_battle_only,is_mega,form_order,order'),
  ]);
  const names = (rows: string[][], column = 1) => new Map(rows.map(row => [row[0], row[column]]));
  const speciesInfo = new Map(species.map(([id, name, , parent, chain]) => [id, { name, parent, chain }]));
  const triggerNames = names(triggers);
  const groupNames = names(groups);
  const speciesNames = names(species);
  const moveNames = names(moves);
  const typeNames = names(types);
  const itemNames = names(items);
  const defaultForms = new Map(forms.filter(([, , form, , , isDefault, battle, mega]) =>
    !form && isDefault === '1' && battle === '0' && mega === '0').map(([id, name, , pokemon]) => [id, { name, pokemon }]));
  const matchesBase = (formId: string, pokemonId: string | undefined) => {
    const form = defaultForms.get(formId);
    return form?.pokemon === pokemonId && form?.name === speciesNames.get(pokemonId ?? '');
  };
  const formNames = names(forms);
  const labels: Record<string, Map<string, string>> = {
    trigger_item_id: itemNames, held_item_id: itemNames, known_move_id: moveNames, used_move_id: moveNames,
    known_move_type_id: typeNames, party_type_id: typeNames, party_species_id: speciesNames, trade_species_id: speciesNames,
    location_id: names(locations, 2), region_id: names(regions), gender_id: names(genders),
    required_pokemon_form_id: formNames, evolved_pokemon_form_id: formNames,
  };
  const remaining = scope === '--remaining';
  const [localRows, imported] = await prisma.$transaction(async tx => {
    await tx.$executeRaw`SET TRANSACTION READ ONLY`;
    return [await tx.$queryRaw<{ id: number; name: string; pokedexNumber: number; speciesId: number; externalId: number | null }[]>`
      SELECT p.id, p.name, p."pokedexNumber", p."speciesId", s."externalId"
      FROM "Pokemon" p LEFT JOIN "PokemonSourceIdentity" s
        ON s."pokemonId" = p.id AND s.namespace = 'pokemon'
      WHERE NOT EXISTS (SELECT 1 FROM "PokemonLegacyAlias" a WHERE a."legacyPokemonId" = p.id)
    `, remaining ? await tx.$queryRaw<{ sourceId: number }[]>`
      SELECT "sourceId" FROM "PokemonEvolutionCondition" WHERE "referenceRevision" = ${revision}
    ` : []];
  }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
  const local = new Map(localRows.map(row => [String(row.pokedexNumber), row]));
  const crosswalk = new Map(localRows.filter(row => row.externalId != null).map(row => [String(row.externalId), row]));
  const existing = new Set(imported.map(row => row.sourceId));
  const pokemon = new Map(sourcePokemon.map(row => [row[0], row]));
  const speciesDefaults = new Map(sourcePokemon.filter(row => row[7] === '1').map(row => [row[2], row[0]]));
  const formIndex = new Map(forms.map(row => [row[0], row]));
  function endpoint(speciesId: string, formId: string) {
    const form = formId ? formIndex.get(formId) : undefined;
    if (formId && (!form || form[6] !== '0' || form[7] !== '0')) return undefined;
    const id = form ? form[3] : speciesDefaults.get(speciesId);
    if (!id) return undefined;
    const source = pokemon.get(id);
    const candidate = crosswalk.get(id) ?? local.get(id);
    if (!source || source[2] !== speciesId || candidate?.name !== source[1] ||
        candidate.speciesId !== Number(speciesId) || (candidate.externalId != null && candidate.externalId !== Number(id))) return undefined;
    return candidate;
  }
  const rows: Row[] = [];
  const deferred = [];
  for (const [sourceId, toId, triggerId, groupId, , ...criteriaRaw] of raw) {
    if (existing.has(Number(sourceId))) continue;
    const entry = speciesInfo.get(toId);
    const trigger = triggerNames.get(triggerId);
    const sourceVersionGroup = groupNames.get(groupId);
    const requiredForm = criteriaRaw[keys.indexOf('required_pokemon_form_id')];
    const evolvedForm = criteriaRaw[keys.indexOf('evolved_pokemon_form_id')];
    const formSpecific = (requiredForm && !matchesBase(requiredForm, entry?.parent)) ||
      (evolvedForm && !matchesBase(evolvedForm, toId));
    const from = entry?.parent ? endpoint(entry.parent, requiredForm) : undefined;
    const to = endpoint(toId, evolvedForm);
    if ((!remaining && (formSpecific || from?.name !== speciesInfo.get(entry?.parent ?? '')?.name || to?.name !== entry?.name)) ||
        !entry?.chain || !from || !to || !trigger || !sourceVersionGroup) {
      deferred.push({ sourceId: Number(sourceId), reason: formSpecific ? 'unverified form mapping' : 'unverified species or source scope',
        requiredForm: requiredForm || null, evolvedForm: evolvedForm || null, species: toId, group: groupId });
      continue;
    }
    const criteria: Row['criteria'] = {};
    keys.forEach((key, index) => {
      const value = criteriaRaw[index];
      if (!value) return;
      if (booleanKeys.has(key)) {
        if (value === '1') criteria[key] = true;
      } else if (labels[key]) {
        criteria[key] = { id: Number(value), name: labels[key].get(value) ?? '' };
      } else if (key === 'time_of_day' || key === 'condition_expression') {
        criteria[key] = value;
      } else {
        criteria[key] = Number(value);
      }
    });
    rows.push({ sourceId: Number(sourceId), fromPokemonId: from.id, toPokemonId: to.id, fromNumber: from.pokedexNumber,
      toNumber: to.pokedexNumber, fromName: from.name, toName: to.name, chainSourceId: Number(entry.chain), sourceVersionGroup, trigger, criteria });
  }
  await writePlan(file, { kind, target: databaseTarget(), revision, total: raw.length, rows, deferred });
}

main().catch(error => {
  console.error(error instanceof Prisma.PrismaClientKnownRequestError ? error.code : error.message);
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
