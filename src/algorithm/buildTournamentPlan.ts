import type { TournamentConfig, MatchPlan } from '../types';
import { buildMatchPlan } from './buildMatchPlan';

export function buildTournamentPlan(config: TournamentConfig): MatchPlan[] {
  const plans: MatchPlan[] = [];
  let cursor = 0;

  config.opponents.forEach((opponent, matchIndex) => {
    if (!config.crossMatchRotation) {
      cursor = 0;
    }

    const { plan, finalCursor } = buildMatchPlan({
      matchIndex,
      opponentName: opponent,
      config,
      startCursor: cursor,
    });

    plans.push(plan);
    cursor = finalCursor;
  });

  return plans;
}
