import type { Prisma } from '@prisma/client';
import { access } from 'node:fs/promises';
import { resolve } from 'node:path';
import { slug } from './data-safety.js';

export type GuideEntity = { kind: 'pokemon' | 'item' | 'move' | 'ability' | 'location'; key: string; label: string; id?: number; artwork?: true };
const routes = { item: '/items', move: '/moves', ability: '/abilities' };

export function parseGuideEntity(input: unknown): GuideEntity {
  if (!input || typeof input !== 'object') throw new Error('Invalid guide entity');
  const { kind, key, label, id, artwork } = input as GuideEntity;
  if (!['pokemon', 'item', 'move', 'ability', 'location'].includes(kind) || typeof key !== 'string' || key.length > 120 ||
      !slug.test(key) || typeof label !== 'string' || !label.trim() || label.length > 120 ||
      (kind === 'location' ? id !== undefined : !Number.isInteger(id) || id! < 1 || id! > 2147483647) ||
      (artwork !== undefined && (artwork !== true || kind !== 'pokemon'))) throw new Error('Invalid guide entity');
  return { kind, key, label: label.trim(), id, artwork };
}

export function guideEntityUrl(entity: GuideEntity, game: string) {
  if (entity.kind === 'pokemon') return '/?pokemon=' + entity.id;
  if (entity.kind === 'location') return '/locations?version=' + game + '&q=' + entity.key;
  return routes[entity.kind] + '?q=' + entity.key;
}

export function guideArtwork(entity: GuideEntity) {
  return '/images/pokemon/normal/' + entity.key + '.webp';
}

export async function validateGuideEntities(tx: Prisma.TransactionClient, entities: GuideEntity[], game: string) {
  const unique = new Map(entities.map(entity => [JSON.stringify([entity.kind, entity.key, entity.id, entity.artwork]), entity]));
  for (const { kind, key, id, artwork } of unique.values()) {
    const found = kind === 'pokemon' ? await tx.pokemon.findFirst({ where: { pokedexNumber: id, name: key }, select: { id: true } })
      : kind === 'item' ? await tx.item.findUnique({ where: { id, name: key }, select: { id: true } })
      : kind === 'move' ? await tx.move.findUnique({ where: { id, name: key }, select: { id: true } })
      : kind === 'ability' ? await tx.ability.findUnique({ where: { id, name: key }, select: { id: true } })
      : process.env.POKEDEX_VERSIONED_ENCOUNTER_READS === '1'
        ? (await tx.$queryRaw<{ id: number }[]>`
            SELECT id FROM "EncounterCatalog" WHERE "versionName" = ${game} AND "locationName" = ${key} LIMIT 1
          `)[0]
        : await tx.encounter.findFirst({ where: { versionName: game, locationName: key }, select: { id: true } });
    if (!found) throw new Error('Guide entity does not resolve for ' + game + ' — ' + kind + '/' + key);
    if (artwork) await access(resolve('public/images/pokemon/normal', key + '.webp'));
  }
  return unique.size;
}
