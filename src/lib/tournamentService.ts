import { supabase } from './supabase';
import type { Tournament, TournamentConfig, MatchPlan, LiveMatchState } from '../types';

function rowToTournament(row: Record<string, unknown>): Tournament {
  return {
    id: row.id as string,
    userId: row.user_id as string,
    shareToken: row.share_token as string,
    config: row.config as TournamentConfig,
    matchPlans: row.match_plans as MatchPlan[],
    liveState: row.live_state as LiveMatchState,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

export async function listTournaments(): Promise<Tournament[]> {
  const { data, error } = await supabase
    .from('tournaments')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []).map(rowToTournament);
}

export async function getTournament(id: string): Promise<Tournament> {
  const { data, error } = await supabase
    .from('tournaments')
    .select('*')
    .eq('id', id)
    .single();

  if (error) throw error;
  return rowToTournament(data);
}

export async function getByShareToken(shareToken: string): Promise<Tournament> {
  const { data, error } = await supabase
    .from('tournaments')
    .select('*')
    .eq('share_token', shareToken)
    .single();

  if (error) throw error;
  return rowToTournament(data);
}

export async function createTournament(
  config: TournamentConfig,
  matchPlans: MatchPlan[],
  liveState: LiveMatchState,
): Promise<Tournament> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data, error } = await supabase
    .from('tournaments')
    .insert({
      user_id: user.id,
      config,
      match_plans: matchPlans,
      live_state: liveState,
    })
    .select()
    .single();

  if (error) throw error;
  return rowToTournament(data);
}

export async function updateTournament(
  id: string,
  updates: Partial<{ config: TournamentConfig; matchPlans: MatchPlan[]; liveState: LiveMatchState }>,
): Promise<void> {
  const payload: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (updates.config) payload.config = updates.config;
  if (updates.matchPlans) payload.match_plans = updates.matchPlans;
  if (updates.liveState) payload.live_state = updates.liveState;

  const { error } = await supabase.from('tournaments').update(payload).eq('id', id);
  if (error) throw error;
}

export async function updateLiveState(id: string, liveState: LiveMatchState): Promise<void> {
  return updateTournament(id, { liveState });
}

export async function deleteTournament(id: string): Promise<void> {
  const { error } = await supabase.from('tournaments').delete().eq('id', id);
  if (error) throw error;
}
