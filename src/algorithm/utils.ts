import type { Player, SubstitutionEvent } from '../types';

export function modWrap(n: number, m: number): number {
  return ((n % m) + m) % m;
}

export const POSITION_PRESETS: Record<number, string[]> = {
  4: ['Goalkeeper', 'Defender', 'Midfielder', 'Striker'],
  5: ['Goalkeeper', 'Defender', 'Midfielder', 'Midfielder', 'Striker'],
  6: ['Goalkeeper', 'Left Back', 'Right Back', 'Midfielder', 'Midfielder', 'Striker'],
  7: ['Goalkeeper', 'Left Back', 'Right Back', 'Centre Mid', 'Left Wing', 'Right Wing', 'Striker'],
  8: ['Goalkeeper', 'Left Back', 'Right Back', 'Centre Back', 'Centre Mid', 'Left Wing', 'Right Wing', 'Striker'],
  9: ['Goalkeeper', 'Left Back', 'Centre Back', 'Right Back', 'Centre Mid', 'Left Mid', 'Right Mid', 'Second Striker', 'Striker'],
  10: ['Goalkeeper', 'Left Back', 'Centre Back', 'Centre Back', 'Right Back', 'Left Mid', 'Centre Mid', 'Centre Mid', 'Right Mid', 'Striker'],
  11: ['Goalkeeper', 'Left Back', 'Centre Back', 'Centre Back', 'Right Back', 'Left Mid', 'Centre Mid', 'Centre Mid', 'Right Mid', 'Second Striker', 'Striker'],
};

export function formatSubInstruction(sub: SubstitutionEvent, players: Player[]): string {
  const on = players.find((p) => p.id === sub.playerOnId)?.name ?? 'Unknown';
  const off = players.find((p) => p.id === sub.playerOffId)?.name ?? 'Unknown';
  return `${on}, you replace ${off} as ${sub.positionLabel}`;
}
