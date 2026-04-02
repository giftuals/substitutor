import type { TournamentConfig, MatchPlan, LineupSegment, SubstitutionEvent } from '../types';
import { modWrap } from './utils';

export interface BuildMatchOptions {
  matchIndex: number;
  opponentName: string;
  config: TournamentConfig;
  startCursor: number; // which player index starts the first bench slot
}

export interface BuildMatchResult {
  plan: MatchPlan;
  finalCursor: number;
}

interface Window {
  startMinute: number;
  endMinute: number;
  pitchPlayerIds: string[];   // length === pitchSize, in position order
  benchPlayerIds: string[];
}

export function buildMatchPlan(opts: BuildMatchOptions): BuildMatchResult {
  const { matchIndex, opponentName, config, startCursor } = opts;
  const { players, positions, pitchSize, matchDurationMinutes, rotationIntervalMinutes } = config;

  const N = players.length;
  const K = pitchSize;
  const B = N - K; // bench size

  // Compute time windows
  const windows: Window[] = [];
  let t = 0;
  let windowIndex = 0;
  let cursor = startCursor;

  while (t < matchDurationMinutes) {
    const end = Math.min(t + rotationIntervalMinutes, matchDurationMinutes);

    // pitchSlots: players at indices cursor, cursor+1, ..., cursor+K-1 (mod N)
    const pitchPlayerIds: string[] = [];
    for (let i = 0; i < K; i++) {
      pitchPlayerIds.push(players[modWrap(cursor + i, N)].id);
    }

    const benchPlayerIds: string[] = [];
    for (let i = 0; i < B; i++) {
      benchPlayerIds.push(players[modWrap(cursor + K + i, N)].id);
    }

    // Apply position rotation: position for player at slot i is positions[(i + windowIndex) % K]
    windows.push({ startMinute: t, endMinute: end, pitchPlayerIds, benchPlayerIds });

    // Advance cursor by bench size (so next window's bench is the previous window's bench)
    if (B > 0) {
      cursor = modWrap(cursor + B, N);
    }

    t = end;
    windowIndex++;
  }

  // Build segments
  const segments: LineupSegment[] = [];
  windows.forEach((w, wi) => {
    w.pitchPlayerIds.forEach((playerId, slotIndex) => {
      const positionId = positions[modWrap(slotIndex + wi, K)].id;
      segments.push({
        playerId,
        positionId,
        startMinute: w.startMinute,
        endMinute: w.endMinute,
        isBench: false,
      });
    });
    w.benchPlayerIds.forEach((playerId) => {
      segments.push({
        playerId,
        positionId: 'bench',
        startMinute: w.startMinute,
        endMinute: w.endMinute,
        isBench: true,
      });
    });
  });

  // Build substitutions by diffing adjacent windows
  const substitutions: SubstitutionEvent[] = [];
  for (let wi = 1; wi < windows.length; wi++) {
    const prev = windows[wi - 1];
    const curr = windows[wi];

    // Who comes on: in curr.pitchPlayerIds but not in prev.pitchPlayerIds
    const prevPitchSet = new Set(prev.pitchPlayerIds);
    const currPitchSet = new Set(curr.pitchPlayerIds);

    const comingOn = curr.pitchPlayerIds.filter((id) => !prevPitchSet.has(id));
    const goingOff = prev.pitchPlayerIds.filter((id) => !currPitchSet.has(id));

    // Match coming-on players to positions they're filling
    comingOn.forEach((playerOnId, idx) => {
      const playerOffId = goingOff[idx] ?? goingOff[0];

      // Find which position playerOnId occupies in curr window
      const slotIndex = curr.pitchPlayerIds.indexOf(playerOnId);
      const positionIndex = modWrap(slotIndex + wi, K);
      const position = positions[positionIndex];

      substitutions.push({
        minute: curr.startMinute,
        playerOnId,
        playerOffId,
        positionId: position.id,
        positionLabel: position.label,
      });
    });
  }

  // Starting lineup: positionId → playerId for window 0
  const startingLineup: Record<string, string> = {};
  if (windows.length > 0) {
    windows[0].pitchPlayerIds.forEach((playerId, slotIndex) => {
      const positionId = positions[modWrap(slotIndex, K)].id;
      startingLineup[positionId] = playerId;
    });
  }

  return {
    plan: { matchIndex, opponentName, segments, substitutions, startingLineup },
    finalCursor: cursor,
  };
}
