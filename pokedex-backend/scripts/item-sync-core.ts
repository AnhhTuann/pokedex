import type { Prisma } from '@prisma/client';
import { catalogRows } from './ability-repair-core.js';
import { slug } from './data-safety.js';

export const itemRevision = 'de6760be38b60a3024f1d9054330ff265f0dc619';
export const itemSnapshotHashes = {
  items: 'f08cd6dc30b447cb91cbe9232c79052e8521f32f6105bb1489b5bfabf4ca3241',
  item_categories: '8bfcaaf1dfe45d33a8cc374a602f2424e1c37ad68bab222f090cd95c691660d7',
  item_pockets: '8ba8329ca4a72fca13df87cebe1b67ea389ed61ac856d2c9b8073e6bd077aff4',
};
export const spriteRevision = '97d1af6e69e0ca7b988526c1722d4e7f63ab5790';
const spriteRoot = 'https://raw.githubusercontent.com/PokeAPI/sprites/';

type Dataset = Record<keyof typeof itemSnapshotHashes, string>;
type PriceState = 'confirmed-positive' | 'unpriced-or-unknown' | 'source-disagreement';
type Scope = { game: string; expansion?: string; supported: boolean };
export type ItemCandidate = {
  sourceId: number; name: string; category: string; pocket: string; classification: string;
  scope: Scope | null;
  snapshotCost: number | null; snapshotFlingPower: number | null; snapshotFlingEffectId: number | null;
};

function number(value: string, minimum = 0) {
  const parsed = Number(value);
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(parsed) || parsed < minimum) throw new Error('Invalid item snapshot number');
  return parsed;
}

function nullable(value: string) {
  return value === '' ? null : number(value);
}

function scopeFor(id: number): Scope | null {
  if (id >= 2057 && id <= 2099) return { game: 'scarlet-violet', supported: true };
  if (id >= 2100 && id <= 2159 || id >= 2161 && id <= 2190) {
    return { game: 'scarlet-violet', expansion: 'the-teal-mask', supported: true };
  }
  if (id >= 2191 && id <= 2218 || id === 2232) return { game: 'scarlet-violet', expansion: 'the-indigo-disk', supported: true };
  if (id === 2160 || id >= 2219 && id <= 2231 || id === 2278) {
    return { game: 'legends-arceus', supported: id !== 2219 };
  }
  if (id >= 2233 && id <= 2277) return { game: 'legends-za', supported: true };
  return null;
}

function classificationFor(id: number, category: string, pocket: string) {
  if (id === 2219) return 'transfer-marker';
  if (category === 'mega-stones') return 'mega-stone';
  if (category === 'event-items') return 'story-event';
  if (category === 'evolution') return 'evolution';
  if (pocket === 'pokeballs') return 'poke-ball';
  if (pocket === 'machines') return 'tm-hm';
  if (pocket === 'berries' || id === 2278) return 'berry';
  if (pocket === 'key') return 'key-item';
  if (pocket === 'medicine') return 'medicine';
  if (category === 'held-items') return 'held-item';
  if (['picnic', 'tm-materials'].includes(category)) return 'game-specific';
  return 'main-series';
}

export function buildItemCandidates(snapshot: Dataset, names: string[]) {
  const pockets = new Map(catalogRows(snapshot.item_pockets, 'id,identifier').map(([id, pocket]) => [id, pocket]));
  const categories = new Map(catalogRows(snapshot.item_categories, 'id,pocket_id,identifier')
    .map(([id, pocketId, category]) => [id, { category, pocket: pockets.get(pocketId) }]));
  const wanted = new Set(names);
  if (wanted.size !== names.length || names.some(name => !slug.test(name))) throw new Error('Invalid item candidates');
  const ids = new Set<number>();
  const rows: ItemCandidate[] = [];
  for (const [id, name, categoryId, cost, flingPower, flingEffect] of catalogRows(snapshot.items,
    'id,identifier,category_id,cost,fling_power,fling_effect_id')) {
    const sourceId = number(id, 1);
    if (ids.has(sourceId)) throw new Error('Duplicate source item ID');
    ids.add(sourceId);
    if (!wanted.delete(name)) continue;
    const taxonomy = categories.get(categoryId);
    if (!taxonomy?.pocket) throw new Error('Unresolved item category or pocket');
    const { category, pocket } = taxonomy;
    rows.push({
      sourceId, name, category, pocket, scope: scopeFor(sourceId), classification: classificationFor(sourceId, category, pocket),
      snapshotCost: nullable(cost), snapshotFlingPower: nullable(flingPower), snapshotFlingEffectId: nullable(flingEffect),
    });
  }
  if (wanted.size) throw new Error('Candidates absent from pinned item snapshot');
  return rows;
}

const clean = (value: unknown) => typeof value === 'string' && value.trim() ? value.replace(/\s+/g, ' ').trim() : null;
type Link = { name?: string; url?: string };
type ItemApi = {
  id?: number; name?: string; category?: Link; cost?: unknown; fling_power?: unknown; fling_effect?: Link | null;
  names?: { language?: Link; name?: unknown }[];
  flavor_text_entries?: { language?: Link; version_group?: Link; text?: unknown }[];
  effect_entries?: { language?: Link; effect?: unknown; short_effect?: unknown }[];
  game_indices?: { generation?: Link; game_index?: number }[];
  sprites?: { default?: string | null };
};

export function verifyItem(candidate: ItemCandidate, live: ItemApi, livePocket: string | undefined) {
  if (live.id !== candidate.sourceId || live.name !== candidate.name) throw new Error('Item source identity differs');
  if (!Array.isArray(live.names) || !Array.isArray(live.flavor_text_entries) ||
      !Array.isArray(live.effect_entries) || !Array.isArray(live.game_indices)) throw new Error('Invalid Item API payload');
  const liveCost = live.cost === null || Number.isSafeInteger(live.cost) && Number(live.cost) >= 0 ? live.cost as number | null : null;
  const positivePrice = (liveCost ?? 0) > 0 || (candidate.snapshotCost ?? 0) > 0;
  const priceState: PriceState = !positivePrice ? 'unpriced-or-unknown'
    : liveCost === candidate.snapshotCost ? 'confirmed-positive' : 'source-disagreement';
  const flavors = live.flavor_text_entries.filter(entry => entry.language?.name === 'en' && clean(entry.text));
  const flavorText = clean(flavors.find(entry => entry.version_group?.name === candidate.scope?.game)?.text);
  const effect = live.effect_entries.find(entry => entry.language?.name === 'en');
  const englishName = clean(live.names.find(entry => entry.language?.name === 'en')?.name);
  const reviewedNameSource = !englishName && candidate.sourceId === 2278 && candidate.name === 'hopo-berry'
    ? 'https://www.serebii.net/legendsarceus/items.shtml' : null;
  const officialName = englishName ?? (reviewedNameSource ? 'Hopo Berry' : null);
  const metadataConflict = live.category?.name !== candidate.category || livePocket !== candidate.pocket;
  const liveFlingEffect = live.fling_effect?.url?.match(/\/item-fling-effect\/(\d+)\/$/)?.[1];
  const flingConflict = (live.fling_power ?? null) !== candidate.snapshotFlingPower ||
    (liveFlingEffect ? Number(liveFlingEffect) : null) !== candidate.snapshotFlingEffectId;
  return {
    officialName, reviewedNameSource, price: { snapshot: candidate.snapshotCost, live: liveCost, state: priceState },
    liveCategory: live.category?.name ?? null, livePocket: livePocket ?? null, metadataConflict, flingConflict,
    gameIndices: live.game_indices, flavorGroups: [...new Set(flavors.map(entry => entry.version_group?.name).filter(Boolean))],
    shortEffect: clean(effect?.short_effect),
    apiSprite: live.sprites?.default ?? null,
    fields: {
      name: candidate.name, category: candidate.category, pocket: candidate.pocket,
      cost: priceState === 'confirmed-positive' ? liveCost : null,
      flingPower: flingConflict ? null : candidate.snapshotFlingPower,
      flingEffect: !flingConflict && candidate.snapshotFlingEffectId ? clean(live.fling_effect?.name) : null,
      effect: clean(effect?.effect), flavorText,
    },
  };
}

export function pinnedItemSprite(url: unknown) {
  if (typeof url !== 'string' || !url.startsWith(spriteRoot)) return null;
  const match = url.slice(spriteRoot.length).match(/^master\/sprites\/items\/([a-z0-9-]+\.png)$/);
  return match ? spriteRoot + spriteRevision + '/sprites/items/' + match[1] : null;
}

export type ItemReportRow = ItemCandidate & {
  status: 'existing' | 'verified' | 'held' | 'conflict' | 'failed';
  reason?: string;
  existingId?: number;
  verification?: ReturnType<typeof verifyItem>;
  artwork?: { local: 'valid' | 'missing' | 'invalid'; remote: 'valid' | 'missing' | 'invalid' | 'unlisted'; source: string | null; chosen: string | null };
};

export async function applyItems(tx: Prisma.TransactionClient, rows: ItemReportRow[]) {
  if (rows.some(row => row.status === 'failed')) throw new Error('Retry failed items before applying');
  const before = await tx.item.count();
  const createdRows: { id: number; name: string; sourceId: number }[] = [];
  let kept = 0;
  for (const row of rows) {
    if (row.status !== 'verified') continue;
    if (!row.scope?.supported || !row.verification?.officialName || !row.verification.fields.flavorText ||
        row.verification.metadataConflict || row.verification.fields.name !== row.name || !row.artwork) {
      throw new Error('Item row is inconsistent with verification');
    }
    if (await tx.item.findUnique({ where: { name: row.name }, select: { id: true } })) {
      kept++;
      continue;
    }
    const inserted = await tx.item.create({
      data: { ...row.verification.fields, spriteUrl: row.artwork.chosen },
      select: { id: true },
    });
    createdRows.push({ id: inserted.id, name: row.name, sourceId: row.sourceId });
  }
  return { before, created: createdRows.length, kept, after: before + createdRows.length, createdRows };
}
