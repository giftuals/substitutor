import { useNavigate, useParams } from 'react-router-dom';
import { useTournament } from '../../hooks/useTournament';
import { computeFairness } from '../../algorithm/fairness';
import type { MatchPlan, Tournament } from '../../types';

interface Props {
  tournament?: Tournament;
  readOnly?: boolean;
}

function ScheduleContent({ tournament, readOnly = false }: Props) {
  const navigate = useNavigate();
  const { config, matchPlans, id, shareToken } = tournament!;
  const fairness = computeFairness(matchPlans, config.players);

  function getWindowLabels(_plan: MatchPlan): string[] {
    const labels: string[] = [];
    let t = 0;
    while (t < config.matchDurationMinutes) {
      const end = Math.min(t + config.rotationIntervalMinutes, config.matchDurationMinutes);
      labels.push(`${t}–${end}`);
      t = end;
    }
    return labels;
  }

  function getPlayerWindowCell(plan: MatchPlan, playerId: string, windowLabel: string): string {
    const [startStr] = windowLabel.split('–');
    const startMinute = parseInt(startStr, 10);
    const seg = plan.segments.find(
      (s) => s.playerId === playerId && s.startMinute === startMinute,
    );
    if (!seg) return '';
    if (seg.isBench) return 'BENCH';
    return config.positions.find((p) => p.id === seg.positionId)?.label ?? '';
  }

  function handleShare() {
    const url = `${window.location.origin}/view/${shareToken}`;
    navigator.clipboard.writeText(url).then(() => alert('Share link copied!'));
  }

  return (
    <div className="schedule-screen">
      <header className="schedule-header">
        <div>
          <button className="back-btn" onClick={() => navigate(readOnly ? '/' : '/home')}>&larr; {readOnly ? 'Back' : 'Home'}</button>
          <h1>{config.name}</h1>
        </div>
        <div className="schedule-header-actions">
          {!readOnly && (
            <>
              <button className="btn-secondary" onClick={handleShare}>Share</button>
              <button className="btn-primary" onClick={() => navigate(`/tournament/${id}/live`)}>
                Start match
              </button>
            </>
          )}
        </div>
      </header>

      <div className="fairness-bar">
        <span>Playing time range: <strong>{fairness.minMinutes}–{fairness.maxMinutes} min</strong></span>
      </div>

      {matchPlans.map((plan) => {
        const windowLabels = getWindowLabels(plan);
        return (
          <section key={plan.matchIndex} className="match-section">
            <h2>Match {plan.matchIndex + 1} vs {plan.opponentName}</h2>
            <div className="rotation-table-wrapper">
              <table className="rotation-table">
                <thead>
                  <tr>
                    <th>Player</th>
                    {windowLabels.map((label) => <th key={label}>{label}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {config.players.map((player) => (
                    <tr key={player.id}>
                      <td className="player-name-cell">{player.name}</td>
                      {windowLabels.map((label) => {
                        const cell = getPlayerWindowCell(plan, player.id, label);
                        return (
                          <td
                            key={label}
                            className={cell === 'BENCH' ? 'cell-bench' : cell ? 'cell-pitch' : ''}
                          >
                            {cell}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {plan.substitutions.length > 0 && (
              <div className="sub-list">
                <h3>Substitutions</h3>
                {plan.substitutions.map((sub, i) => {
                  const on = config.players.find((p) => p.id === sub.playerOnId)?.name;
                  const off = config.players.find((p) => p.id === sub.playerOffId)?.name;
                  return (
                    <p key={i} className="sub-item">
                      Min {sub.minute}: <strong>{on}</strong>, you replace <strong>{off}</strong> as {sub.positionLabel}
                    </p>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}

export default function ScheduleScreen() {
  const { id } = useParams<{ id: string }>();
  const { tournament, loading, error } = useTournament(id!);

  if (loading) return <p className="loading">Loading…</p>;
  if (error || !tournament) return <p className="error">{error ?? 'Not found'}</p>;

  return <ScheduleContent tournament={tournament} />;
}

export { ScheduleContent };
