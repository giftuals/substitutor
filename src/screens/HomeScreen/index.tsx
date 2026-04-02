import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useTournaments } from '../../hooks/useTournaments';
import { deleteTournament } from '../../lib/tournamentService';

export default function HomeScreen() {
  const navigate = useNavigate();
  const { tournaments, loading, error, reload } = useTournaments();

  async function handleDelete(id: string) {
    if (!confirm('Delete this tournament?')) return;
    await deleteTournament(id);
    reload();
  }

  function handleShare(shareToken: string) {
    const url = `${window.location.origin}/view/${shareToken}`;
    navigator.clipboard.writeText(url).then(() => alert('Share link copied!'));
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    navigate('/login');
  }

  return (
    <div className="home-screen">
      <header className="home-header">
        <h1>Substitutor</h1>
        <div className="home-actions">
          <button className="btn-primary" onClick={() => navigate('/tournament/new')}>
            New Tournament
          </button>
          <button className="btn-ghost" onClick={handleSignOut}>
            Sign out
          </button>
        </div>
      </header>

      {loading && <p className="loading">Loading…</p>}
      {error && <p className="error">{error}</p>}

      {!loading && tournaments.length === 0 && (
        <div className="home-empty">
          <p>No tournaments yet.</p>
          <button className="btn-primary" onClick={() => navigate('/tournament/new')}>
            Create your first tournament
          </button>
        </div>
      )}

      <div className="tournament-list">
        {tournaments.map((t) => (
          <div key={t.id} className="tournament-card">
            <div className="tournament-card-info">
              <h2>{t.config.name}</h2>
              <p className="tournament-meta">
                {t.config.opponents.join(' · ')} &middot; {t.config.players.length} players
              </p>
              <p className="tournament-date">
                {new Date(t.createdAt).toLocaleDateString()}
              </p>
            </div>
            <div className="tournament-card-actions">
              <button className="btn-primary" onClick={() => navigate(`/tournament/${t.id}`)}>
                Open
              </button>
              <button className="btn-secondary" onClick={() => handleShare(t.shareToken)}>
                Share
              </button>
              <button className="btn-danger" onClick={() => handleDelete(t.id)}>
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
