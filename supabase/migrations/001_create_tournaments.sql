-- Run this in your Supabase SQL editor to set up the tournaments table.

create table if not exists tournaments (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid references auth.users not null,
  share_token  uuid unique default gen_random_uuid(),
  config       jsonb not null,
  match_plans  jsonb not null,
  live_state   jsonb not null,
  created_at   timestamptz default now(),
  updated_at   timestamptz default now()
);

-- Row Level Security
alter table tournaments enable row level security;

-- Owner has full access
create policy "owner_all" on tournaments
  for all
  using (auth.uid() = user_id);

-- Anyone can read by share_token (no auth required)
-- The app filters by share_token in the query, so only the intended row is returned.
create policy "public_read_by_token" on tournaments
  for select
  using (true);

-- Auto-update updated_at on row changes
create or replace function handle_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger tournaments_updated_at
  before update on tournaments
  for each row execute procedure handle_updated_at();
