import { prisma } from '../db/prisma.js';

export const itemService = {
  getAllItems: async ({ search = '', limit = 20, offset = 0 }: any) => {
    const where: any = {};
    if (search) {
      where.name = { contains: search, mode: 'insensitive' };
    }

    const totalCount = await prisma.item.count({ where });
    const results = await prisma.item.findMany({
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
