create table public.live_table_shares (
  owner_id uuid not null references auth.users(id) on delete cascade,
  run_id uuid not null,
  token uuid not null unique default gen_random_uuid(),
  expires_at timestamptz not null default (now() + interval '24 hours'),
  player_view jsonb,
  primary key (owner_id, run_id)
);

alter table public.live_table_shares enable row level security;
revoke all on public.live_table_shares from public, anon, authenticated;

-- Only the owner can start, inspect, publish to, or close a room.
create function public.manage_live_table(p_run uuid, p_action text, p_view jsonb default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  owner uuid := auth.uid();
  room public.live_table_shares%rowtype;
begin
  if owner is null then
    raise exception 'Sign in to share a table.' using errcode = '42501';
  end if;

  case p_action
    when 'start' then
      insert into public.live_table_shares (owner_id, run_id)
      values (owner, p_run)
      on conflict (owner_id, run_id) do update
      set token = excluded.token, expires_at = excluded.expires_at, player_view = null
      where live_table_shares.expires_at <= now();
    when 'publish' then
      if p_view is null or jsonb_typeof(p_view) <> 'object' or pg_column_size(p_view) > 65536
        or coalesce(p_view->>'kind', '') not in ('scene', 'board')
        or jsonb_typeof(p_view->'title') is distinct from 'string'
        or p_view - array['kind', 'campaignTitle', 'title', 'readAloud', 'picture', 'board', 'boardState'] <> '{}'::jsonb then
        raise exception 'Invalid player view.' using errcode = '22023';
      end if;
      update public.live_table_shares set player_view = p_view
      where owner_id = owner and run_id = p_run and expires_at > now();
    when 'stop' then
      delete from public.live_table_shares where owner_id = owner and run_id = p_run;
      return null;
    when 'status' then
      null;
    else
      raise exception 'Unknown table action.' using errcode = '22023';
  end case;

  select * into room from public.live_table_shares
  where owner_id = owner and run_id = p_run and expires_at > now();
  if not found then return null; end if;
  return jsonb_build_object('token', room.token, 'expiresAt', room.expires_at, 'title', room.player_view->>'title');
end;
$$;

-- A link can read precisely one published view. It never grants table access.
create function public.read_live_table(p_token uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('view', player_view)
  from public.live_table_shares
  where token = p_token and expires_at > now();
$$;

revoke all on function public.manage_live_table(uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.manage_live_table(uuid, text, jsonb) to authenticated;
revoke all on function public.read_live_table(uuid) from public, anon, authenticated;
grant execute on function public.read_live_table(uuid) to anon, authenticated;
