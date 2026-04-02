import { useNavigate, useParams } from 'react-router-dom';
import { useTournamentByShareToken } from '../../hooks/useTournament';
import { ScheduleContent } from '../ScheduleScreen';

export default function SharedViewScreen() {
  const { shareToken } = useParams<{ shareToken: string }>();
  const navigate = useNavigate();
  const { tournament, loading, error } = useTournamentByShareToken(shareToken!);

  if (loading) return <p className="loading">Loading…</p>;
  if (error || !tournament) return (
    <div className="shared-error">
      <p className="error">This plan could not be found or the link has expired.</p>
      <button className="btn-primary" onClick={() => navigate('/login')}>Sign in</button>
    </div>
  );

  return (
    <div>
      <div className="shared-banner">
        <p>Read-only view &mdash; <button className="btn-link" onClick={() => navigate('/login')}>Sign in to create your own plans</button></p>
      </div>
      <ScheduleContent tournament={tournament} readOnly />
    </div>
  );
}
