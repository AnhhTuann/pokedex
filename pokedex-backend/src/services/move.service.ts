import { normalizeCatalogSearch } from '../lib/display-name.js';
import { prisma } from '../db/prisma.js';

export const moveService = {
  getAllMoves: async ({ gen = null, type = '', damageClass = '', limit = 20, offset = 0, search = '' }: any) => {
    const where: any = {};
    if (gen !== null && gen !== undefined) {
      where.generation = gen;
    }
    if (type) {
      where.type = { equals: type.toLowerCase(), mode: 'insensitive' };
    }
    if (damageClass) {
      where.damageClass = { equals: damageClass.toLowerCase(), mode: 'insensitive' };
    }
    if (search) {
      const slug = normalizeCatalogSearch(search);
      where.OR = [search, slug].filter(Boolean).map(name => ({ name: { contains: name, mode: 'insensitive' } }));
    }

    const totalCount = await prisma.move.count({ where });
    const results = await prisma.move.findMany({
      where,
      orderBy: { name: 'asc' },
      take: Math.min(10_000, Math.max(0, limit ?? 20)),
      skip: Math.max(0, offset ?? 0)
    });

    return {
      results,
      totalCount
    };
  }
};
