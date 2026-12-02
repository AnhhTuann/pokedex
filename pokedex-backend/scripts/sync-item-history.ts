import 'dotenv/config';
import { Prisma, PrismaClient } from '@prisma/client';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { catalogRows } from './ability-repair-core.js';
import { hash, requireDisposableDatabase, requireReviewedPlan, writePlan } from './data-safety.js';
import { itemSnapshotHashes } from './item-sync-core.js';
import { revision, snapshotHashes } from './move-sync-core.js';

const prisma = new PrismaClient();
const kind = 'versioned-item-evidence-v1';
const files = {
  items: [itemSnapshotHashes.items, 'id,identifier,category_id,cost,fling_power,fling_effect_id'],
  item_prices: ['a4c9e2165600959edd5c7c91df7e2747b0244556f9eff6f96b2b27d1c3647ea5', 'item_id,version_group_id,currency_id,purchase_price,sell_price'],
  pokemon_items: ['c58e513aeaa6c6938c701ad8038936663bd4b7b28dc9dda5e2aa8a05ebc8b379', 'pokemon_id,version_id,item_id,rarity'],
  currencies: ['e68cc6a2dacd9f1283406299345b8be2dda3b8ae40e152f4949198c87dac4f9d', 'id,identifier'],
  versions: ['70083465865a6a69a9aad2be3fc3915078c6ff740f14a090b1367d8ec9cfc3cd', 'id,version_group_id,identifier'],
  version_groups: [snapshotHashes.version_groups, 'id,identifier,generation_id,order'],
} as const;

type Identity = { itemId: number; itemName: string };
type Price = Identity & { versionGroup: string; currency: string; purchasePrice: number | null; sellPrice: number | null; purchaseState: string };
type Held = Identity & { versionName: string };

async function main() {
  const target = requireDisposableDatabase();
  const [mode, path, argument] = process.argv.slice(2);
  if (!path || !argument) throw new Error('Pass mode, plan path and snapshot directory or SHA-256');
  if (mode === '--apply') {
    const raw = await readFile(path, 'utf8');
    const plan = JSON.parse(raw) as { kind: string; target: string; revision: string; prices: Price[]; held: Held[] };
    requireReviewedPlan(raw, argument, plan.target);
    if (plan.kind !== kind || plan.revision !== revision || !Array.isArray(plan.prices) || !Array.isArray(plan.held)) throw new Error('Invalid item history plan');
    const counts = await prisma.$transaction(async tx => {
      const items = new Map((await tx.item.findMany({ select: { id: true, name: true } })).map(row => [row.id, row.name]));
      for (const row of [...plan.prices, ...plan.held]) if (items.get(row.itemId) !== row.itemName) throw new Error('Item identity changed');
      const prices = plan.prices.length ? await tx.$executeRaw`
        INSERT INTO "ItemVersionPrice" ("itemId","versionGroup",currency,"purchasePrice","sellPrice","purchaseState","referenceRevision")
        VALUES ${Prisma.join(plan.prices.map(row => Prisma.sql`(${row.itemId},${row.versionGroup},${row.currency},${row.purchasePrice},${row.sellPrice},${row.purchaseState},${revision})`))}
        ON CONFLICT DO NOTHING
      ` : 0;
      let held = 0;
      for (let offset = 0; offset < plan.held.length; offset += 500) {
        held += await tx.$executeRaw`
          INSERT INTO "ItemVersionHeldEvidence" ("itemId","versionName","referenceRevision")
          VALUES ${Prisma.join(plan.held.slice(offset, offset + 500).map(row => Prisma.sql`(${row.itemId},${row.versionName},${revision})`))}
          ON CONFLICT DO NOTHING
        `;
      }
      return { prices, held };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 60000 });
    console.log(JSON.stringify(counts));
    return;
  }
  if (mode !== '--dry-run') throw new Error('Expected --dry-run or --apply');
  async function csv(key: keyof typeof files) {
    const document = await readFile(join(argument, key + '.csv'), 'utf8');
    if (hash(document) !== files[key][0]) throw new Error('Unexpected snapshot hash: ' + key);
    return catalogRows(document, files[key][1]);
  }
  const [items, prices, held, currencies, versions, groups] = await Promise.all([
    csv('items'), csv('item_prices'), csv('pokemon_items'), csv('currencies'), csv('versions'), csv('version_groups'),
  ]);
  const local = new Map((await prisma.item.findMany({ select: { id: true, name: true, pocket: true } })).map(row => [row.name, row]));
  const itemNames = new Map(items.map(([id, name]) => [id, name]));
  const currencyNames = new Map(currencies.map(([id, name]) => [id, name]));
  const groupNames = new Map(groups.map(([id, name]) => [id, name]));
  const versionNames = new Map(versions.map(([id, , name]) => [id, name]));
  const deferred = { prices: [] as string[][], held: [] as string[][] };
  const resultPrices: Price[] = [];
  const resultHeld = new Map<string, Held>();
  for (const row of prices) {
    const [sourceId, groupId, currencyId, purchase, sell] = row;
    const item = local.get(itemNames.get(sourceId) ?? '');
    const versionGroup = groupNames.get(groupId);
    const currency = currencyNames.get(currencyId);
    if (!item || !versionGroup || !currency) { deferred.prices.push(row); continue; }
    resultPrices.push({ itemId: item.id, itemName: item.name, versionGroup, currency,
      purchasePrice: purchase === '' ? null : Number(purchase), sellPrice: sell === '' ? null : Number(sell),
      purchaseState: purchase === '' ? 'not-listed' : 'priced' });
  }
  for (const row of held) {
    const [, versionId, sourceId, rarity] = row;
    const item = local.get(itemNames.get(sourceId) ?? '');
    const versionName = versionNames.get(versionId);
    if (!item || !versionName || Number(rarity) <= 0 || item.pocket === 'key-items') { deferred.held.push(row); continue; }
    resultHeld.set(`${item.id}:${versionName}`, { itemId: item.id, itemName: item.name, versionName });
  }
  await writePlan(path, { kind, target, revision, prices: resultPrices, held: [...resultHeld.values()], deferred });
}

main().catch(error => {
  console.error(error instanceof Prisma.PrismaClientKnownRequestError ? error.code : error.message);
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
