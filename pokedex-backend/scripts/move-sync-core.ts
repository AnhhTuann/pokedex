import type { Prisma } from '@prisma/client';
import { catalogRows } from './ability-repair-core.js';
import { slug } from './data-safety.js';

export const revision = 'de6760be38b60a3024f1d9054330ff265f0dc619';
export const snapshotHashes = {
  moves: 'bda125c910e66d1117e7c9547f981aa137d9fb70fe1cba417d8c85590618d7eb',
  types: '37f039c8d722f47d51ba1c5c5ecf9b7007235b1a9a1af2827645c777b70307c8',
  move_damage_classes: 'b7101ceca4dff152537a2fb5c439ca4030b05f86442c643812c0b7b6ccf16f1b',
  pokemon_moves: '24e0ace4ae8841e8879864b11247a5ad7058f34898b53f89df541284fc0847df',
  version_groups: '28da8d89d8eb4966941f81a9e62b3990510ed4d76dd774158246551a8e7707a7',
};
type Dataset = Record<keyof typeof snapshotHashes, string>;
type Stats = {
  name: string; generation: number; type: string; damageClass: string;
  power: number | null; accuracy: number | null; pp: number | null;
};
type Fields = Stats & { description: string | null; effect: string | null };
export type Candidate = {
  sourceId: number;
  stats: Stats;
  classification: string;
  snapshotLearnsetGroups: string[];
  eligible: boolean;
};

function integer(value: string, min = 1) {
  const number = Number(value);
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(number) || number < min) throw new Error('Invalid snapshot number');
  return number;
}

function nullable(value: string) {
  return value === '' ? null : integer(value, 0);
}

function classify(id: number, name: string) {
  if (name.startsWith('g-max-')) return 'g-max-move';
  if (id >= 10001 && id <= 10018) return 'side-series-shadow';
  if ((id >= 622 && id <= 658) || (id >= 695 && id <= 703) || id === 719 || (id >= 723 && id <= 728)) return 'z-move';
  if (name.startsWith('max-')) return 'max-move';
  if (id >= 896 && id <= 900) return 'npc-only';
  if ([165, 781, 782].includes(id)) return 'special-battle';
  if ([603, 606, 607, 610].includes(id)) return 'event-distribution';
  if ((id >= 729 && id <= 741) || [617, 779, 901, 920].includes(id)) return 'game-specific';
  return 'main-series';
}

export function buildMoveCandidates(data: Dataset, names: string[]): Candidate[] {
  const types = new Map(catalogRows(data.types, 'id,identifier,generation_id,damage_class_id').map(([id, name]) => [id, name]));
  const classes = new Map(catalogRows(data.move_damage_classes, 'id,identifier').map(([id, name]) => [id, name]));
  const versions = new Map(catalogRows(data.version_groups, 'id,identifier,generation_id,order').map(([id, name]) => [id, name]));
  const wanted = new Set(names);
  if (wanted.size !== names.length || names.some(name => !/^[a-z0-9]+(?:--?[a-z0-9]+)*$/.test(name))) {
    throw new Error('Invalid or duplicate catalog candidates');
  }
  const groups = new Map<string, Set<string>>();
  for (const [, versionId, moveId] of catalogRows(data.pokemon_moves,
    'pokemon_id,version_group_id,move_id,pokemon_move_method_id,level,order,enhancement_level')) {
    const version = versions.get(versionId);
    if (!version) throw new Error('Unknown version group in snapshot');
    const group = groups.get(moveId) ?? new Set<string>();
    group.add(version);
    groups.set(moveId, group);
  }
  const ids = new Set<number>();
  const rows: Candidate[] = [];
  for (const [id, name, gen, typeId, power, pp, accuracy, , , classId] of catalogRows(data.moves,
    'id,identifier,generation_id,type_id,power,pp,accuracy,priority,target_id,damage_class_id,effect_id,effect_chance,contest_type_id,contest_effect_id,super_contest_effect_id')) {
    const sourceId = integer(id);
    if (ids.has(sourceId)) throw new Error('Duplicate source move ID');
    ids.add(sourceId);
    if (!wanted.delete(name)) continue;
    const type = types.get(typeId);
    const damageClass = classes.get(classId);
    if (!type || !damageClass) throw new Error('Unknown move type or damage class');
    const classification = classify(sourceId, name);
    const snapshotLearnsetGroups = [...(groups.get(id) ?? [])].sort();
    const eligible = (classification === 'main-series' || classification === 'game-specific') &&
      snapshotLearnsetGroups.length > 0 && integer(typeId) <= 18 && slug.test(name);
    rows.push({
      sourceId, classification, snapshotLearnsetGroups, eligible,
      stats: { name, generation: integer(gen), type, damageClass, power: nullable(power), accuracy: nullable(accuracy), pp: nullable(pp) },
    });
  }
  if (wanted.size) throw new Error('Candidates absent from pinned snapshot: ' + [...wanted].join(', '));
  return rows;
}

type ApiMove = {
  id?: unknown; name?: unknown; generation?: { url?: unknown }; type?: { name?: unknown }; damage_class?: { name?: unknown };
  power?: unknown; pp?: unknown; accuracy?: unknown; flavor_text_entries?: unknown; effect_entries?: unknown; effect_chance?: unknown;
};
const clean = (value: unknown) => typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() || null : null;

function english(entries: unknown, key: 'flavor_text' | 'effect', preferredGroups: string[] = []) {
  if (!Array.isArray(entries)) throw new Error('Invalid move text entries');
  const usable = entries.filter(entry => entry?.language?.name === 'en' && clean(entry[key]));
  return usable.filter(entry => preferredGroups.includes(entry.version_group?.name)).at(-1) ?? usable[0];
}

export function verifyMove(candidate: Candidate, api: ApiMove) {
  const { stats, sourceId } = candidate;
  if (api.id !== sourceId || api.name !== stats.name) throw new Error('Move identity mismatch');
  const apiStats = {
    generation: Number(String(api.generation?.url).match(/\/generation\/(\d+)\/$/)?.[1]),
    type: api.type?.name, damageClass: api.damage_class?.name,
    power: api.power, pp: api.pp, accuracy: api.accuracy,
  };
  const differences = Object.entries(apiStats).filter(([key, value]) => stats[key as keyof Stats] !== value)
    .map(([key, live]) => ({ field: key, snapshot: stats[key as keyof Stats], live: live ?? null }));
  const flavor = english(api.flavor_text_entries, 'flavor_text', sourceId === 617
    ? ['legends-za']
    : candidate.snapshotLearnsetGroups);
  const description = clean(flavor?.flavor_text);
  let effect = clean(english(api.effect_entries, 'effect')?.effect);
  if (effect?.includes('$effect_chance')) {
    effect = typeof api.effect_chance === 'number' ? effect.replaceAll('$effect_chance', String(api.effect_chance)) : null;
  }
  return { fields: { ...stats, description, effect }, differences, descriptionVersionGroup: flavor?.version_group?.name ?? null };
}

export type MoveReportRow = Candidate & {
  status: 'existing' | 'held' | 'verified' | 'conflict' | 'failed';
  verification?: ReturnType<typeof verifyMove>;
  existingId?: number;
  reason?: string;
};

export async function applyMoves(tx: Prisma.TransactionClient, rows: MoveReportRow[]) {
  if (rows.some(row => row.eligible && row.status === 'failed')) throw new Error('Retry failed eligible candidates before applying');
  const before = await tx.move.count();
  const createdRows: { id: number; sourceId: number; name: string }[] = [];
  let kept = 0;
  for (const row of rows) {
    if (!row.eligible || row.status !== 'verified' || !row.verification) continue;
    const fields: Fields = row.verification.fields;
    if (row.verification.differences.length || fields.name !== row.stats.name) throw new Error('Move verification inconsistent');
    const current = await tx.move.findUnique({ where: { name: fields.name } });
    if (current) {
      kept++;
      continue;
    }
    const inserted = await tx.move.create({ data: fields, select: { id: true } });
    createdRows.push({ id: inserted.id, sourceId: row.sourceId, name: fields.name });
  }
  return { before, created: createdRows.length, kept, after: before + createdRows.length, createdRows };
}
