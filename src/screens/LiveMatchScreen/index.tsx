import { useEffect, useReducer, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTournament } from '../../hooks/useTournament';
import { useMatchTimer } from '../../hooks/useMatchTimer';
import { useVibration } from '../../hooks/useVibration';
import { liveMatchReducer } from '../../store/liveMatchReducer';
import { updateLiveState } from '../../lib/tournamentService';
import { formatSubInstruction } from '../../algorithm/utils';
import type { Tournament } from '../../types';

function pad(n: number) {
  return String(n).padStart(2, '0');
}

function LiveMatchContent({ tournament }: { tournament: Tournament }) {
  const navigate = useNavigate();
  const vibrate = useVibration();
  const { config, matchPlans, id, liveState: savedState } = tournament;

  const resumeMinute = savedState.currentMinute > 0 ? savedState.currentMinute : 0;

  const [uiState, dispatch] = useReducer(liveMatchReducer, {
    currentMatchIndex: savedState.currentMatchIndex,
    elapsedSeconds: resumeMinute * 60,
    isRunning: false,
    confirmedSubIndices: savedState.confirmedSubs[savedState.currentMatchIndex] ?? [],
  });

  const timer = useMatchTimer(resumeMinute);

  // Wake lock
  useEffect(() => {
    let wakeLock: WakeLockSentinel | null = null;
    if ('wakeLock' in navigator) {
      navigator.wakeLock.request('screen').then((wl) => { wakeLock = wl; }).catch(() => {});
    }
    return () => { wakeLock?.release().catch(() => {}); };
  }, []);

  const matchIndex = uiState.currentMatchIndex;
  const plan = matchPlans[matchIndex];

  const elapsedMinutes = timer.elapsedMinutes;
  const elapsedSeconds = timer.elapsedSeconds;
  const matchDuration = config.matchDurationMinutes;
  const secondsInMatch = matchDuration * 60;
  const remaining = Math.max(0, secondsInMatch - elapsedSeconds);

  // Compute current lineup
  const currentLineup: Record<string, string> = {}; // positionId → playerId
  if (plan) {
    config.positions.forEach((pos) => {
      const seg = plan.segments.find(
        (s) => !s.isBench && s.positionId === pos.id &&
               s.startMinute <= elapsedMinutes && s.endMinute > elapsedMinutes,
      ) ?? plan.segments.find(
        (s) => !s.isBench && s.positionId === pos.id && s.endMinute === matchDuration,
      );
      if (seg) currentLineup[pos.id] = seg.playerId;
    });
  }

  const benchPlayers = plan
    ? config.players.filter((p) => !Object.values(currentLineup).includes(p.id))
    : [];

  // Due substitutions: those whose minute <= elapsed and not yet confirmed
  const dueSubs = plan
    ? plan.substitutions
        .map((sub, idx) => ({ sub, idx }))
        .filter(({ sub, idx }) => sub.minute <= elapsedMinutes && !uiState.confirmedSubIndices.includes(idx))
    : [];

  // Next sub countdown
  const nextSub = plan?.substitutions.find(
    (sub, idx) => sub.minute > elapsedMinutes && !uiState.confirmedSubIndices.includes(idx),
  );
  const nextSubSeconds = nextSub ? nextSub.minute * 60 - elapsedSeconds : null;

  // Vibrate when a new sub becomes due
  useEffect(() => {
    if (dueSubs.length > 0) vibrate();
  }, [dueSubs.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const confirmSub = useCallback(async (subIdx: number) => {
    dispatch({ type: 'CONFIRM_SUB', subIndex: subIdx });
    const newConfirmed = {
      ...savedState.confirmedSubs,
      [matchIndex]: [...(savedState.confirmedSubs[matchIndex] ?? []), subIdx],
    };
    await updateLiveState(id, {
      ...savedState,
      currentMatchIndex: matchIndex,
      currentMinute: elapsedMinutes,
      confirmedSubs: newConfirmed,
    });
  }, [id, matchIndex, elapsedMinutes, savedState]);

  async function handleEndMatch() {
    timer.pause();
    await updateLiveState(id, {
      ...savedState,
      currentMatchIndex: matchIndex,
      currentMinute: matchDuration,
      isMatchActive: false,
    });
    navigate(`/tournament/${id}/done`, { state: { matchIndex } });
  }

  if (!plan) {
    return (
      <div className="live-screen">
        <p>No match plan found.</p>
        <button onClick={() => navigate(`/tournament/${id}`)}>Back to schedule</button>
      </div>
    );
  }

  return (
    <div className="live-screen">
      <header className="live-header">
        <h2>vs {plan.opponentName}</h2>
        <div className="live-timer">
          {pad(Math.floor(elapsedSeconds / 60))}:{pad(elapsedSeconds % 60)}
        </div>
        <div className="live-timer-controls">
          {!timer.isRunning ? (
            <button className="btn-primary" onClick={timer.start}>
              {elapsedSeconds === 0 ? 'Start' : 'Resume'}
            </button>
          ) : (
            <button className="btn-secondary" onClick={timer.pause}>Pause</button>
          )}
        </div>
        {nextSubSeconds !== null && (
          <div className="next-sub-countdown">
            NEXT SUB IN {pad(Math.floor(nextSubSeconds / 60))}:{pad(nextSubSeconds % 60)}
          </div>
        )}
        {remaining === 0 && (
          <div className="match-ended-notice">Full time!</div>
        )}
      </header>

      {dueSubs.map(({ sub, idx }) => (
        <div key={idx} className="sub-alert">
          <p>{formatSubInstruction(sub, config.players)}</p>
          <button className="btn-confirm" onClick={() => confirmSub(idx)}>Confirm substitution</button>
        </div>
      ))}

      <div className="lineup-grid">
        {config.positions.map((pos) => {
          const playerId = currentLineup[pos.id];
          const playerName = config.players.find((p) => p.id === playerId)?.name ?? '—';
          return (
            <div key={pos.id} className="position-card">
              <span className="position-label">{pos.label}</span>
              <span className="player-name">{playerName}</span>
            </div>
          );
        })}
      </div>

      {benchPlayers.length > 0 && (
        <div className="bench-section">
          <h3>Bench</h3>
          <div className="bench-list">
            {benchPlayers.map((p) => (
              <span key={p.id} className="bench-player">{p.name}</span>
            ))}
          </div>
        </div>
      )}

      <footer className="live-footer">
        <button className="btn-danger" onClick={handleEndMatch}>End match</button>
      </footer>
    </div>
  );
}

export default function LiveMatchScreen() {
  const { id } = useParams<{ id: string }>();
  const { tournament, loading, error } = useTournament(id!);

  if (loading) return <p className="loading">Loading…</p>;
  if (error || !tournament) return <p className="error">{error ?? 'Not found'}</p>;

  return <LiveMatchContent tournament={tournament} />;
}
