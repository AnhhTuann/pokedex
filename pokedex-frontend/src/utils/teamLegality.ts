import { catalogSearch } from '../features/encyclopedia/catalog';

export type GameEvidence = 'supported' | 'unsupported' | 'unknown';

export function selectedMoveEvidence(move: string, selectedMoves: readonly string[], knownMoves: readonly string[]): GameEvidence {
  const key = catalogSearch(move);
  if (selectedMoves.filter(name => catalogSearch(name) === key).length > 1) return 'unsupported';
  return knownMoves.some(name => catalogSearch(name) === key) ? 'supported' : 'unknown';
}

export function canSelectMove(move: string, selectedMoves: readonly string[], slot: number): boolean {
  const key = catalogSearch(move);
  return selectedMoves.every((name, index) => index === slot || catalogSearch(name) !== key);
}
