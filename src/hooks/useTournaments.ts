import { useState, useEffect } from 'react';
import type { Tournament } from '../types';
import { listTournaments } from '../lib/tournamentService';

export function useTournaments() {
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const data = await listTournaments();
      setTournaments(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  return { tournaments, loading, error, reload: load };
}
