export const historicalVersions = {
  platinum: 4,
  heartgold: 4,
  soulsilver: 4,
  black: 5,
  white: 5,
  'black-2': 5,
  'white-2': 5,
} as const;
export type HistoricalVersion = keyof typeof historicalVersions;
