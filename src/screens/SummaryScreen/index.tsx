import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { useTournament } from '../../hooks/useTournament';
import { computeFairness } from '../../algorithm/fairness';
import { updateLiveState } from '../../lib/tournamentService';
import type { Tournament } from '../../types';

function SummaryContent({ tournament }: { tournament: Tournament }) {
  const navigate = useNavigate();
  const location = useLocation();
  const matchIndex: number = (location.state as { matchIndex?: number })?.matchIndex ?? tournament.liveState.currentMatchIndex;

  const { config, matchPlans, id } = tournament;
  const isLastMatch = matchIndex >= matchPlans.length - 1;

  const fairness = computeFairness(matchPlans.slice(0, matchIndex + 1), config.players);

  const maxMinutes = Math.max(...Object.values(fairness.minutesPlayed));

  async function handleNextMatch() {
    const nextIndex = matchIndex + 1;
    await updateLiveState(id, {
      ...tournament.liveState,
      currentMatchIndex: nextIndex,
      currentMinute: 0,
      isMatchActive: false,
    });
    navigate(`/tournament/${id}/live`, { replace: true });
  }

  return (
    <div className="summary-screen">
      <h1>Match {matchIndex + 1} done</h1>
      <h2>vs {matchPlans[matchIndex]?.opponentName}</h2>

      <section className="summary-section">
        <h3>Playing time (cumulative)</h3>
        <div className="minutes-chart">
          {config.players.map((player) => {
            const mins = fairness.minutesPlayed[player.id] ?? 0;
            const pct = maxMinutes > 0 ? (mins / maxMinutes) * 100 : 0;
            return (
              <div key={player.id} className="chart-row">
                <span className="chart-label">{player.name}</span>
                <div className="chart-bar-bg">
                  <div className="chart-bar" style={{ width: `${pct}%` }} />
                </div>
                <span className="chart-value">{mins} min</span>
              </div>
            );
          })}
        </div>
        <p className="fairness-note">Range: {fairness.minMinutes}–{fairness.maxMinutes} min</p>
      </section>

      <div className="summary-actions">
        {!isLastMatch && (
          <button className="btn-primary" onClick={handleNextMatch}>
            Start match {matchIndex + 2} vs {matchPlans[matchIndex + 1]?.opponentName}
          </button>
        )}
        <button className="btn-secondary" onClick={() => navigate(`/tournament/${id}`)}>
          Back to schedule
        </button>
        <button className="btn-ghost" onClick={() => navigate('/home')}>
          Home
        </button>
      </div>
    </div>
  );
}

export default function SummaryScreen() {
  const { id } = useParams<{ id: string }>();
  const { tournament, loading, error } = useTournament(id!);

  if (loading) return <p className="loading">Loading…</p>;
  if (error || !tournament) return <p className="error">{error ?? 'Not found'}</p>;

  return <SummaryContent tournament={tournament} />;
}
