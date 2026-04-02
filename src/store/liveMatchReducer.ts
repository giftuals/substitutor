export interface LiveMatchUIState {
  currentMatchIndex: number;
  elapsedSeconds: number;
  isRunning: boolean;
  confirmedSubIndices: number[]; // indices of substitutions confirmed this match
}

export type LiveMatchAction =
  | { type: 'TICK'; elapsedSeconds: number }
  | { type: 'START' }
  | { type: 'PAUSE' }
  | { type: 'RESUME' }
  | { type: 'CONFIRM_SUB'; subIndex: number }
  | { type: 'NEXT_MATCH' }
  | { type: 'RESET'; matchIndex: number; fromSecond?: number };

export function liveMatchReducer(state: LiveMatchUIState, action: LiveMatchAction): LiveMatchUIState {
  switch (action.type) {
    case 'TICK':
      return { ...state, elapsedSeconds: action.elapsedSeconds };
    case 'START':
    case 'RESUME':
      return { ...state, isRunning: true };
    case 'PAUSE':
      return { ...state, isRunning: false };
    case 'CONFIRM_SUB':
      return {
        ...state,
        confirmedSubIndices: [...state.confirmedSubIndices, action.subIndex],
      };
    case 'NEXT_MATCH':
      return {
        ...state,
        currentMatchIndex: state.currentMatchIndex + 1,
        elapsedSeconds: 0,
        isRunning: false,
        confirmedSubIndices: [],
      };
    case 'RESET':
      return {
        currentMatchIndex: action.matchIndex,
        elapsedSeconds: action.fromSecond ?? 0,
        isRunning: false,
        confirmedSubIndices: [],
      };
    default:
      return state;
  }
}
