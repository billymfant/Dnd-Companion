begin;

create table public.table_rooms (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  invite_token uuid not null unique default gen_random_uuid(),
  invite_expires timestamptz not null default (now() + interval '7 days'),
  run_id uuid,
  campaign_title text not null default '',
  playing boolean not null default false,
  share_sheets boolean not null default true,
  player_view jsonb,
  created_at timestamptz not null default now()
);
create table public.table_room_members (
  room_id uuid not null references public.table_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 60),
  joined_at timestamptz not null default now(),
  primary key (room_id, user_id)
);
alter table public.campaign_characters
  add column room_id uuid references public.table_rooms(id) on delete cascade,
  add column status text not null default 'accepted' check (status in ('accepted', 'offered')),
  alter column run_id drop not null;

alter table public.table_rooms enable row level security;
revoke all on public.table_rooms from public, anon, authenticated;
alter table public.table_room_members enable row level security;
revoke all on public.table_room_members from public, anon, authenticated;

-- Upgrade: every shared group with at least one claimed hero becomes a room.
insert into public.table_rooms (owner_id, name, run_id, campaign_title, playing)
select owner_id, coalesce(nullif(left(min(campaign_title), 80), ''), 'My table'), run_id, min(campaign_title), true
from public.campaign_characters
group by owner_id, run_id
having count(player_id) > 0;

update public.campaign_characters c set room_id = r.id
from public.table_rooms r
where r.owner_id = c.owner_id and r.run_id = c.run_id;

-- A member holds one hero per room: keep the lowest id, release the rest.
update public.campaign_characters c set player_id = null
where c.room_id is not null and c.player_id is not null and exists (
  select 1 from public.campaign_characters k
  where k.room_id = c.room_id and k.player_id = c.player_id and k.id < c.id
);

insert into public.table_room_members (room_id, user_id, display_name)
select distinct c.room_id, c.player_id, coalesce(nullif(left(u.raw_user_meta_data->>'display_name', 60), ''), 'Player')
from public.campaign_characters c
join auth.users u on u.id = c.player_id
where c.room_id is not null;

alter table public.campaign_characters drop column invite_token, drop column invite_expires;

create unique index campaign_characters_room_hero on public.campaign_characters (room_id, hero_id) where room_id is not null;
create unique index campaign_characters_room_holder on public.campaign_characters (room_id, player_id) where room_id is not null and player_id is not null;
drop function public.seed_campaign_characters(uuid, text, jsonb);
drop function public.list_campaign_characters(uuid);
drop function public.manage_campaign_character(uuid, text);

create function public.create_table_room(p_name text, p_run uuid, p_title text, p_party jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  owner uuid := auth.uid();
  room_name text := left(btrim(coalesce(p_name, '')), 80);
  result uuid;
begin
  if owner is null then
    raise exception 'Sign in to run a table.' using errcode = '42501';
  end if;
  if room_name = '' or jsonb_typeof(p_party) is distinct from 'array' then
    raise exception 'Could not create this table.' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtext('table_rooms:' || owner::text));
  if (select count(*) from public.table_rooms where owner_id = owner) >= 20 then
    raise exception 'You can run up to 20 tables.';
  end if;
  if jsonb_array_length(p_party) > 50 then
    raise exception 'A table holds up to 50 heroes.';
  end if;
  -- A session plays at one table; the app reconnects to that table instead of making a second.
  if exists (select 1 from public.table_rooms where owner_id = owner and run_id = p_run) then
    raise exception 'This session already has a table.';
  end if;
  insert into public.table_rooms (owner_id, name, run_id, campaign_title)
  values (owner, room_name, p_run, left(coalesce(p_title, ''), 200))
  returning id into result;
  insert into public.campaign_characters (owner_id, room_id, run_id, hero_id, campaign_title, sheet)
  select owner, result, null, (entry->>'id')::uuid, left(coalesce(p_title, ''), 200), entry->'sheet'
  from jsonb_array_elements(p_party) entry
  on conflict (room_id, hero_id) where room_id is not null do nothing;
  return result;
end;
$$;

create function public.attach_table_room(p_room uuid, p_run uuid, p_title text, p_party jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  owner uuid := auth.uid();
  title text := left(coalesce(p_title, ''), 200);
  added integer;
begin
  perform 1 from public.table_rooms where id = p_room and owner_id = owner for update;
  if owner is null or not found then
    raise exception 'Table unavailable.';
  end if;
  if jsonb_typeof(p_party) is distinct from 'array' then
    raise exception 'Could not register this party.' using errcode = '22023';
  end if;
  update public.table_rooms set run_id = p_run, campaign_title = title, playing = false where id = p_room;
  insert into public.campaign_characters (owner_id, room_id, run_id, hero_id, campaign_title, sheet)
  select owner, p_room, null, (entry->>'id')::uuid, title, entry->'sheet'
  from jsonb_array_elements(p_party) entry
  on conflict (room_id, hero_id) where room_id is not null do nothing;
  get diagnostics added = row_count;
  -- An upgraded room may already be past 50; only adding heroes beyond the cap is refused.
  if added > 0 and (select count(*) from public.campaign_characters where room_id = p_room) > 50 then
    raise exception 'A table holds up to 50 heroes.';
  end if;
end;
$$;

create function public.list_table_rooms()
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(entry order by ord, name), '[]'::jsonb) from (
    select 0 as ord, r.name, jsonb_build_object('id', r.id, 'name', r.name, 'role', 'dm', 'runId', r.run_id,
      'campaignTitle', r.campaign_title, 'playing', r.playing, 'heroName', null) as entry
    from public.table_rooms r
    where r.owner_id = auth.uid()
    union all
    select 1, r.name, jsonb_build_object('id', r.id, 'name', r.name, 'role', 'player', 'runId', null,
      'campaignTitle', r.campaign_title, 'playing', r.playing,
      'heroName', (select c.sheet->'identity'->>'name' from public.campaign_characters c
                   where c.room_id = r.id and c.player_id = m.user_id and c.status = 'accepted'))
    from public.table_rooms r
    join public.table_room_members m on m.room_id = r.id
    where m.user_id = auth.uid()
  ) rooms;
$$;

-- An invite link reveals only the table's name, and only while it is valid.
create function public.peek_table_room(p_token uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('name', name)
  from public.table_rooms
  where invite_token = p_token and invite_expires > now();
$$;

create function public.join_table_room(p_token uuid, p_name text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  member uuid := auth.uid();
  room public.table_rooms%rowtype;
begin
  select * into room from public.table_rooms
  where invite_token = p_token and invite_expires > now() for update;
  if member is null or not found then
    raise exception 'This invite is no longer valid. Ask your DM for a new one.';
  end if;
  if room.owner_id = member then
    raise exception 'You run this table.';
  end if;
  if exists (select 1 from public.table_room_members where room_id = room.id and user_id = member) then
    return room.id;
  end if;
  if (select count(*) from public.table_room_members where room_id = room.id) >= 12 then
    raise exception 'This table is full.';
  end if;
  insert into public.table_room_members (room_id, user_id, display_name)
  values (room.id, member, coalesce(nullif(left(btrim(p_name), 60), ''), 'Player'));
  return room.id;
end;
$$;

create function public.leave_table_room(p_room uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  member uuid := auth.uid();
begin
  -- Room first, as everywhere else (room, hero, member), so a leave never deadlocks a DM action.
  perform 1 from public.table_rooms where id = p_room for update;
  if member is null or not found then return; end if;
  delete from public.table_room_members where room_id = p_room and user_id = member;
  if not found then return; end if;
  update public.campaign_characters set player_id = null
  where room_id = p_room and player_id = member and status = 'accepted';
  delete from public.campaign_characters
  where room_id = p_room and player_id = member and status = 'offered';
end;
$$;

-- Owners see everything; members see accepted heroes plus their own rows, never the invite or run.
create function public.read_table_room(p_room uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  caller uuid := auth.uid();
  room public.table_rooms%rowtype;
  is_owner boolean;
begin
  if caller is null then
    raise exception 'Sign in to open this table.';
  end if;
  select * into room from public.table_rooms where id = p_room;
  if not found then
    raise exception 'Table unavailable.';
  end if;
  is_owner := room.owner_id = caller;
  if not is_owner and not exists (
    select 1 from public.table_room_members where room_id = room.id and user_id = caller) then
    raise exception 'Table unavailable.';
  end if;
  return jsonb_build_object(
    'id', room.id, 'name', room.name, 'role', case when is_owner then 'dm' else 'player' end,
    'campaignTitle', room.campaign_title, 'playing', room.playing, 'shareSheets', room.share_sheets,
    'view', room.player_view,
    'members', (
      select coalesce(jsonb_agg(jsonb_build_object('userId', m.user_id, 'name', m.display_name,
        'heroId', (select c.id from public.campaign_characters c
                   where c.room_id = room.id and c.player_id = m.user_id and c.status = 'accepted'))
        order by m.joined_at, m.display_name), '[]'::jsonb)
      from public.table_room_members m where m.room_id = room.id),
    'heroes', (
      select coalesce(jsonb_agg(
        jsonb_build_object('id', c.id, 'heroId', c.hero_id, 'status', c.status, 'holder', c.player_id,
          'mine', coalesce(c.player_id = caller, false), 'name', c.sheet->'identity'->>'name',
          'className', c.sheet->>'class', 'level', (c.sheet->>'level')::integer,
          'revision', c.revision, 'levelAwarded', c.level_awarded)
        || case when is_owner or c.player_id = caller or (room.share_sheets and c.status = 'accepted')
             then jsonb_build_object('sheet', c.sheet) else '{}'::jsonb end
        order by c.sheet->'identity'->>'name'), '[]'::jsonb)
      from public.campaign_characters c
      where c.room_id = room.id and (c.status = 'accepted' or is_owner or c.player_id = caller))
  ) || case when is_owner
       then jsonb_build_object('runId', room.run_id,
              'invite', jsonb_build_object('token', room.invite_token, 'expiresAt', room.invite_expires))
       else '{}'::jsonb end;
end;
$$;

revoke all on function public.create_table_room(text, uuid, text, jsonb), public.attach_table_room(uuid, uuid, text, jsonb),
  public.list_table_rooms(), public.peek_table_room(uuid), public.join_table_room(uuid, text),
  public.leave_table_room(uuid), public.read_table_room(uuid) from public, anon, authenticated;
grant execute on function public.create_table_room(text, uuid, text, jsonb), public.attach_table_room(uuid, uuid, text, jsonb),
  public.list_table_rooms(), public.peek_table_room(uuid), public.join_table_room(uuid, text),
  public.leave_table_room(uuid), public.read_table_room(uuid) to authenticated;

commit;
