import type { MatchPlan, Player } from '../types';

export interface FairnessSummary {
  minutesPlayed: Record<string, number>; // playerId → minutes
  minMinutes: number;
  maxMinutes: number;
  range: number;
  positionCounts: Record<string, Record<string, number>>; // playerId → positionId → count
}

export function computeFairness(matchPlans: MatchPlan[], players: Player[]): FairnessSummary {
  const minutesPlayed: Record<string, number> = {};
  const positionCounts: Record<string, Record<string, number>> = {};

  players.forEach((p) => {
    minutesPlayed[p.id] = 0;
    positionCounts[p.id] = {};
  });

  matchPlans.forEach((match) => {
    match.segments.forEach((seg) => {
      if (!seg.isBench) {
        minutesPlayed[seg.playerId] = (minutesPlayed[seg.playerId] ?? 0) + (seg.endMinute - seg.startMinute);
        const pc = positionCounts[seg.playerId] ?? {};
        pc[seg.positionId] = (pc[seg.positionId] ?? 0) + 1;
        positionCounts[seg.playerId] = pc;
      }
    });
  });

  const values = players.map((p) => minutesPlayed[p.id] ?? 0);
  const minMinutes = Math.min(...values);
  const maxMinutes = Math.max(...values);

  return { minutesPlayed, minMinutes, maxMinutes, range: maxMinutes - minMinutes, positionCounts };
}
