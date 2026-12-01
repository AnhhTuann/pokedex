const axes = [
  { key: 'hp', label: 'HP', axis: 'HP' },
  { key: 'attack', label: 'Attack', axis: 'Attack' },
  { key: 'defense', label: 'Defense', axis: 'Defense' },
  { key: 'special-attack', label: 'Special Attack', axis: 'Sp. Atk' },
  { key: 'special-defense', label: 'Special Defense', axis: 'Sp. Def' },
  { key: 'speed', label: 'Speed', axis: 'Speed' },
] as const;

type Stat = { name: string; value: number };

export function comparePokemonStats(left: readonly Stat[], right: readonly Stat[]) {
  const leftValues = new Map(left.map(({ name, value }) => [name, value]));
  const rightValues = new Map(right.map(({ name, value }) => [name, value]));
  const rows = axes.map(axis => ({
    ...axis,
    a: leftValues.get(axis.key) ?? null,
    b: rightValues.get(axis.key) ?? null,
  }));
  return {
    rows,
    max: Math.max(255, ...rows.flatMap(({ a, b }) => [a ?? 0, b ?? 0])),
    totalA: rows.every(row => row.a !== null) ? rows.reduce((total, row) => total + (row.a ?? 0), 0) : null,
    totalB: rows.every(row => row.b !== null) ? rows.reduce((total, row) => total + (row.b ?? 0), 0) : null,
  };
}
