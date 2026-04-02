import { describe, it, expect } from 'vitest';
import { buildMatchPlan } from '../algorithm/buildMatchPlan';
import { buildTournamentPlan } from '../algorithm/buildTournamentPlan';
import { computeFairness } from '../algorithm/fairness';
import type { TournamentConfig } from '../types';

function makeConfig(overrides: Partial<TournamentConfig> = {}): TournamentConfig {
  return {
    name: 'Test Cup',
    opponents: ['Team A', 'Team B', 'Team C'],
    players: [
      { id: 'p1', name: 'Alice' },
      { id: 'p2', name: 'Bob' },
      { id: 'p3', name: 'Carol' },
      { id: 'p4', name: 'Dave' },
      { id: 'p5', name: 'Eve' },
      { id: 'p6', name: 'Frank' },
      { id: 'p7', name: 'Grace' },
      { id: 'p8', name: 'Hank' },
      { id: 'p9', name: 'Iris' },
    ],
    positions: [
      { id: 'pos1', label: 'Goalkeeper' },
      { id: 'pos2', label: 'Left Back' },
      { id: 'pos3', label: 'Right Back' },
      { id: 'pos4', label: 'Centre Mid' },
      { id: 'pos5', label: 'Left Wing' },
      { id: 'pos6', label: 'Right Wing' },
      { id: 'pos7', label: 'Striker' },
    ],
    pitchSize: 7,
    matchDurationMinutes: 60,
    rotationIntervalMinutes: 15,
    crossMatchRotation: false,
    ...overrides,
  };
}

describe('buildMatchPlan', () => {
  it('produces the correct number of segments', () => {
    const config = makeConfig();
    const { plan } = buildMatchPlan({ matchIndex: 0, opponentName: 'Team A', config, startCursor: 0 });
    // 9 players × 4 windows = 36 segments
    expect(plan.segments.length).toBe(36);
  });

  it('every player appears in every window', () => {
    const config = makeConfig();
    const { plan } = buildMatchPlan({ matchIndex: 0, opponentName: 'Team A', config, startCursor: 0 });
    const windows = [0, 15, 30, 45];
    for (const start of windows) {
      const ids = plan.segments.filter((s) => s.startMinute === start).map((s) => s.playerId);
      expect(ids.sort()).toEqual(config.players.map((p) => p.id).sort());
    }
  });

  it('exactly pitchSize players are on pitch per window', () => {
    const config = makeConfig();
    const { plan } = buildMatchPlan({ matchIndex: 0, opponentName: 'Team A', config, startCursor: 0 });
    const windowStarts = [...new Set(plan.segments.map((s) => s.startMinute))];
    for (const start of windowStarts) {
      const pitchCount = plan.segments.filter((s) => s.startMinute === start && !s.isBench).length;
      expect(pitchCount).toBe(config.pitchSize);
    }
  });

  it('generates substitution events between windows', () => {
    const config = makeConfig();
    const { plan } = buildMatchPlan({ matchIndex: 0, opponentName: 'Team A', config, startCursor: 0 });
    // 4 windows → 3 substitution moments; with 2 bench players swapped each time, expect subs
    expect(plan.substitutions.length).toBeGreaterThan(0);
    for (const sub of plan.substitutions) {
      expect(sub.playerOnId).not.toBe(sub.playerOffId);
      expect(sub.positionLabel).toBeTruthy();
    }
  });

  it('startingLineup maps all positions', () => {
    const config = makeConfig();
    const { plan } = buildMatchPlan({ matchIndex: 0, opponentName: 'Team A', config, startCursor: 0 });
    expect(Object.keys(plan.startingLineup).length).toBe(config.pitchSize);
  });

  it('handles match duration not divisible by rotation interval', () => {
    const config = makeConfig({ matchDurationMinutes: 50, rotationIntervalMinutes: 15 });
    const { plan } = buildMatchPlan({ matchIndex: 0, opponentName: 'Team A', config, startCursor: 0 });
    const windowStarts = [...new Set(plan.segments.map((s) => s.startMinute))];
    // Windows: 0-15, 15-30, 30-45, 45-50
    expect(windowStarts).toContain(45);
    const lastWindow = plan.segments.filter((s) => s.startMinute === 45);
    expect(lastWindow[0].endMinute).toBe(50);
  });
});

describe('buildTournamentPlan', () => {
  it('returns one plan per opponent', () => {
    const config = makeConfig();
    const plans = buildTournamentPlan(config);
    expect(plans.length).toBe(config.opponents.length);
  });

  it('cross-match rotation changes starting lineup in match 2', () => {
    const config = makeConfig({ crossMatchRotation: true });
    const plans = buildTournamentPlan(config);
    const lineup0 = JSON.stringify(plans[0].startingLineup);
    const lineup1 = JSON.stringify(plans[1].startingLineup);
    expect(lineup0).not.toBe(lineup1);
  });

  it('no cross-match rotation resets cursor to 0 each match', () => {
    const config = makeConfig({ crossMatchRotation: false });
    const plans = buildTournamentPlan(config);
    // All matches start with the same starting lineup since cursor resets
    expect(JSON.stringify(plans[0].startingLineup)).toBe(JSON.stringify(plans[1].startingLineup));
  });
});

describe('computeFairness', () => {
  it('total playing time across players is balanced', () => {
    const config = makeConfig({ crossMatchRotation: true });
    const plans = buildTournamentPlan(config);
    const fairness = computeFairness(plans, config.players);
    // With 3 matches × 60 min, 9 players, 7 on pitch: each player gets ~140 of 180 pitch-minutes
    // Range should be at most 1 rotation interval (15 min)
    expect(fairness.range).toBeLessThanOrEqual(config.rotationIntervalMinutes);
  });

  it('all players are tracked', () => {
    const config = makeConfig();
    const plans = buildTournamentPlan(config);
    const fairness = computeFairness(plans, config.players);
    expect(Object.keys(fairness.minutesPlayed).length).toBe(config.players.length);
  });
});

describe('edge cases', () => {
  it('works with exactly pitchSize + 1 players (one bench spot)', () => {
    const config = makeConfig({
      players: [
        { id: 'p1', name: 'A' }, { id: 'p2', name: 'B' }, { id: 'p3', name: 'C' },
        { id: 'p4', name: 'D' }, { id: 'p5', name: 'E' }, { id: 'p6', name: 'F' },
        { id: 'p7', name: 'G' }, { id: 'p8', name: 'H' },
      ],
      pitchSize: 7,
    });
    const { plan } = buildMatchPlan({ matchIndex: 0, opponentName: 'X', config, startCursor: 0 });
    const windowStarts = [...new Set(plan.segments.map((s) => s.startMinute))];
    for (const start of windowStarts) {
      const pitchCount = plan.segments.filter((s) => s.startMinute === start && !s.isBench).length;
      expect(pitchCount).toBe(7);
    }
  });
});
