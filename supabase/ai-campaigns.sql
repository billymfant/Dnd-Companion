-- Additive AI campaign storage. AI characters live INSIDE this protected
-- document, never in the legacy publicly writable characters table.
create table if not exists public.ai_campaigns (
  id uuid primary key,
  code_hash text not null unique,
  revision bigint not null default 0,
  document jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.ai_campaigns enable row level security;
revoke all on public.ai_campaigns from anon, authenticated;
grant all on public.ai_campaigns to service_role;
-- No public policies or Realtime publication: the Node server authenticates
-- member capabilities, projects public state and uses conditional PATCH.
