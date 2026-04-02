export interface Player {
  id: string;
  name: string;
}

export interface Position {
  id: string;
  label: string;
}

export interface TournamentConfig {
  name: string;
  opponents: string[];
  players: Player[];
  positions: Position[];
  pitchSize: number;
  matchDurationMinutes: number;
  rotationIntervalMinutes: number;
  crossMatchRotation: boolean;
}

export interface LineupSegment {
  playerId: string;
  positionId: string;
  startMinute: number;
  endMinute: number;
  isBench: boolean;
}

export interface SubstitutionEvent {
  minute: number;
  playerOnId: string;
  playerOffId: string;
  positionId: string;
  positionLabel: string;
}

export interface MatchPlan {
  matchIndex: number;
  opponentName: string;
  segments: LineupSegment[];
  substitutions: SubstitutionEvent[];
  startingLineup: Record<string, string>; // positionId → playerId
}

export interface LiveMatchState {
  currentMatchIndex: number;
  currentMinute: number;
  isMatchActive: boolean;
  confirmedSubs: Record<number, number[]>; // matchIndex → array of confirmed sub indices
  minutesPlayed: Record<string, number>;   // playerId → total minutes played
  positionCounts: Record<string, Record<string, number>>; // playerId → positionId → count
}

export interface Tournament {
  id: string;
  userId: string;
  shareToken: string;
  config: TournamentConfig;
  matchPlans: MatchPlan[];
  liveState: LiveMatchState;
  createdAt: string;
  updatedAt: string;
}
