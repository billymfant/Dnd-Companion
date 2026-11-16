-- Spirit of the Realm. Additive: legacy companion tables are untouched.
create table if not exists public.realms (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id),
  name text not null check (length(trim(name)) between 1 and 80),
  ruleset text not null check (ruleset in ('5e-2014','5e-2024','story')),
  capacity integer not null default 8 check (capacity between 1 and 8),
  invite_code text not null unique default upper(substr(replace(gen_random_uuid()::text,'-',''),1,12)),
  phase text not null default 'draft' check (phase in ('draft','ready')),
  answers jsonb not null default '{}',
  world jsonb not null default '{}',
  state jsonb not null default '{}',
  recap text not null default '',
  revision bigint not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists public.realm_members (
  realm_id uuid not null references public.realms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null check (length(trim(display_name)) between 1 and 60),
  last_seen_at timestamptz not null default now(),
  last_read_sequence bigint not null default 0,
  is_present boolean not null default false,
  joined_at timestamptz not null default now(),
  primary key (realm_id,user_id)
);
create table if not exists public.realm_heroes (
  id uuid primary key default gen_random_uuid(),
  realm_id uuid not null,
  user_id uuid not null,
  name text not null check (length(trim(name)) between 1 and 60),
  sheet jsonb not null check (jsonb_typeof(sheet) = 'object'),
  created_at timestamptz not null default now(),
  unique(realm_id,user_id),
  foreign key (realm_id,user_id) references public.realm_members(realm_id,user_id) on delete cascade
);
create table if not exists public.realm_events (
  id bigint generated always as identity primary key,
  realm_id uuid not null references public.realms(id) on delete cascade,
  user_id uuid references auth.users(id),
  kind text not null check (kind in ('player','spirit','dice')),
  author text not null,
  content text not null,
  request_id uuid,
  created_at timestamptz not null default now()
);
create index if not exists realm_events_history on public.realm_events(realm_id,id desc);
create index if not exists realm_members_user on public.realm_members(user_id);
-- Never expose this table to browser roles, even to the creator.
create table if not exists public.realm_private (
  realm_id uuid primary key references public.realms(id) on delete cascade,
  memory text not null default '',
  lock_token uuid,
  lock_nonce uuid,
  lock_until timestamptz
);
alter table public.realm_private add column if not exists lock_nonce uuid;
create table if not exists public.realm_ai_requests (
  request_id uuid primary key,
  realm_id uuid not null references public.realms(id) on delete cascade,
  user_id uuid not null references auth.users(id),
  mode text not null,
  status text not null default 'pending',
  attempts integer not null default 1,
  created_at timestamptz not null default now()
);
alter table public.realm_ai_requests add column if not exists attempts integer not null default 1;
create index if not exists realm_ai_rate on public.realm_ai_requests(user_id,created_at desc);

create or replace function public.is_realm_member(p_realm uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from realm_members where realm_id=p_realm and user_id=auth.uid());
$$;
revoke all on function public.is_realm_member(uuid) from public;
grant execute on function public.is_realm_member(uuid) to authenticated;

alter table public.realms enable row level security;
alter table public.realm_members enable row level security;
alter table public.realm_heroes enable row level security;
alter table public.realm_events enable row level security;
alter table public.realm_private enable row level security;
alter table public.realm_ai_requests enable row level security;
revoke all on public.realm_private,public.realm_ai_requests from anon,authenticated;
revoke all on public.realms,public.realm_members,public.realm_heroes,public.realm_events from anon,authenticated;
grant select on public.realms,public.realm_members,public.realm_heroes,public.realm_events to authenticated;
grant all on public.realms,public.realm_members,public.realm_heroes,public.realm_events,public.realm_private,public.realm_ai_requests to service_role;
grant usage,select on sequence public.realm_events_id_seq to service_role;
drop policy if exists realm_read on public.realms;
create policy realm_read on public.realms for select to authenticated using (public.is_realm_member(id));
drop policy if exists member_read on public.realm_members;
create policy member_read on public.realm_members for select to authenticated using (public.is_realm_member(realm_id));
drop policy if exists hero_read on public.realm_heroes;
create policy hero_read on public.realm_heroes for select to authenticated using (public.is_realm_member(realm_id));
drop policy if exists event_read on public.realm_events;
create policy event_read on public.realm_events for select to authenticated using (public.is_realm_member(realm_id));

create or replace function public.create_realm(p_name text,p_ruleset text,p_capacity integer,p_display_name text)
returns uuid language plpgsql security definer set search_path=public as $$
declare rid uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first.'; end if;
  if (select count(*) from realms where owner_id=auth.uid()) >= 20 then raise exception 'You can own up to 20 realms.'; end if;
  insert into realms(owner_id,name,ruleset,capacity) values(auth.uid(),trim(p_name),p_ruleset,p_capacity) returning id into rid;
  insert into realm_members(realm_id,user_id,display_name) values(rid,auth.uid(),trim(p_display_name));
  insert into realm_private(realm_id) values(rid);
  return rid;
end $$;
create or replace function public.join_realm(p_code text,p_display_name text)
returns uuid language plpgsql security definer set search_path=public as $$
declare r realms;
begin
  if auth.uid() is null then raise exception 'Sign in first.'; end if;
  select * into r from realms where invite_code=upper(trim(p_code)) for update;
  if r.id is null then raise exception 'No realm has that invite code.'; end if;
  if exists(select 1 from realm_members where realm_id=r.id and user_id=auth.uid()) then return r.id; end if;
  if (select count(*) from realm_members where realm_id=r.id) >= r.capacity then raise exception 'This realm is full.'; end if;
  insert into realm_members(realm_id,user_id,display_name) values(r.id,auth.uid(),trim(p_display_name));
  return r.id;
end $$;
create or replace function public.save_realm_answers(p_realm uuid,p_answers jsonb)
returns void language plpgsql security definer set search_path=public as $$
begin
  perform 1 from realms where id=p_realm and owner_id=auth.uid() and phase='draft' for update;
  if not found then raise exception 'Only the creator can edit a draft realm.'; end if;
  if exists(select 1 from realm_private where realm_id=p_realm and lock_until>now()) then raise exception 'The Spirit is generating this realm. Try again shortly.'; end if;
  if jsonb_typeof(p_answers)<>'object' or length(p_answers::text)>24000 then raise exception 'Invalid answers.'; end if;
  update realms set answers=p_answers where id=p_realm;
end $$;
create or replace function public.save_realm_hero(p_realm uuid,p_name text,p_sheet jsonb)
returns void language plpgsql security definer set search_path=public as $$
declare item jsonb; hp jsonb; rules text;
begin
  perform 1 from realms where id=p_realm and phase='ready' and is_realm_member(id) for update;
  if not found then raise exception 'Join a generated realm first.'; end if;
  if length(p_sheet::text)>120000 or jsonb_typeof(p_sheet)<>'object' or trim(coalesce(p_sheet->'identity'->>'name',''))<>trim(p_name) then raise exception 'Invalid character sheet.'; end if;
  select ruleset into rules from realms where id=p_realm;
  if jsonb_typeof(p_sheet->'identity') is distinct from 'object' or jsonb_typeof(p_sheet->'identity'->'name') is distinct from 'string'
    or (p_sheet ? 'ruleset' and p_sheet->>'ruleset'<>rules) then raise exception 'Invalid character identity or rules system.'; end if;
  if jsonb_typeof(p_sheet->'inventory') is distinct from 'array' or jsonb_array_length(p_sheet->'inventory')>200 then raise exception 'Invalid inventory.'; end if;
  for item in select * from jsonb_array_elements(p_sheet->'inventory') loop
    if jsonb_typeof(item)='string' then
      if length(item#>>'{}') not between 1 and 500 then raise exception 'Invalid inventory item.'; end if;
    elsif jsonb_typeof(item)='object' then
      if jsonb_typeof(item->'name') is distinct from 'string' or length(item->>'name') not between 1 and 500 then raise exception 'Invalid inventory item.'; end if;
    else raise exception 'Invalid inventory item.';
    end if;
  end loop;
  if p_sheet ? 'conditions' then
    if jsonb_typeof(p_sheet->'conditions') is distinct from 'array' or jsonb_array_length(p_sheet->'conditions')>40 then raise exception 'Invalid conditions.'; end if;
    for item in select * from jsonb_array_elements(p_sheet->'conditions') loop
      if jsonb_typeof(item) is distinct from 'string' or length(item#>>'{}')>500 then raise exception 'Invalid condition.'; end if;
    end loop;
  end if;
  hp:=p_sheet->'hp';
  if rules<>'story' or p_sheet ? 'hp' then
    if jsonb_typeof(hp) is distinct from 'object' or jsonb_typeof(hp->'max') is distinct from 'number' or jsonb_typeof(hp->'current') is distinct from 'number' then raise exception 'Invalid hit points.'; end if;
    if (hp->>'max') !~ '^[0-9]{1,4}$' or (hp->>'current') !~ '^[0-9]{1,4}$' then raise exception 'Invalid hit points.'; end if;
    if (hp->>'max')::integer not between 1 and 1000 or (hp->>'current')::integer not between 0 and (hp->>'max')::integer then raise exception 'Invalid hit points.'; end if;
  end if;
  insert into realm_heroes(realm_id,user_id,name,sheet) values(p_realm,auth.uid(),trim(p_name),p_sheet);
end $$;
create or replace function public.touch_realm(p_realm uuid,p_present boolean,p_read bigint default null)
returns void language plpgsql security definer set search_path=public as $$
begin
  update realm_members set last_seen_at=now(),is_present=p_present,
    last_read_sequence=greatest(last_read_sequence,least(coalesce(p_read,0),coalesce((select max(id) from realm_events where realm_id=p_realm),0)))
    where realm_id=p_realm and user_id=auth.uid();
end $$;

-- Service-only lease. All AI operations serialize per realm. Retry tokens are
-- idempotent after completion; expired leases can be safely replaced.
create or replace function public.claim_spirit(p_realm uuid,p_user uuid,p_mode text,p_request uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare r realms; mem realm_members; priv realm_private; old realm_ai_requests; nonce uuid:=gen_random_uuid();
begin
  select * into r from realms where id=p_realm for update;
  select * into mem from realm_members where realm_id=p_realm and user_id=p_user;
  if mem.user_id is null then raise exception 'You are not a member of this realm.'; end if;
  if p_mode not in ('generate','turn','assist') then raise exception 'Unknown Spirit operation.'; end if;
  if p_mode='generate' and (r.owner_id<>p_user or r.phase<>'draft') then raise exception 'Only the creator can generate a draft realm.'; end if;
  if p_mode in ('turn','assist') and r.phase<>'ready' then raise exception 'Generate this realm first.'; end if;
  if p_mode='turn' and not exists(select 1 from realm_heroes where realm_id=p_realm and user_id=p_user) then raise exception 'Create your character first.'; end if;
  select * into old from realm_ai_requests where request_id=p_request;
  if old.request_id is not null then
    if old.realm_id<>p_realm or old.user_id<>p_user or old.mode<>p_mode then raise exception 'Invalid retry token.'; end if;
    if old.status='done' then return jsonb_build_object('done',true); end if;
  end if;
  select * into priv from realm_private where realm_id=p_realm for update;
  if priv.lock_until>now() then raise exception 'The Spirit is answering another request. Try again in a moment.'; end if;
  if (select coalesce(sum(attempts),0) from realm_ai_requests where user_id=p_user and created_at>now()-interval '1 hour')>=120 then raise exception 'Hourly Spirit limit reached. Please take a break.'; end if;
  insert into realm_ai_requests(request_id,realm_id,user_id,mode) values(p_request,p_realm,p_user,p_mode) on conflict(request_id) do update set status='pending',attempts=realm_ai_requests.attempts+1,created_at=now();
  update realm_private set lock_token=p_request,lock_nonce=nonce,lock_until=now()+interval '150 seconds' where realm_id=p_realm;
  update realm_members set last_seen_at=now(),is_present=true where realm_id=p_realm and user_id=p_user;
  return jsonb_build_object('done',false,'revision',r.revision,'lease_token',nonce);
end $$;

-- Remove pre-nonce draft overloads if an earlier development copy was applied.
drop function if exists public.finish_spirit(uuid,uuid,uuid,text,jsonb,text,integer);
drop function if exists public.release_spirit(uuid,uuid);
create or replace function public.finish_spirit(p_realm uuid,p_user uuid,p_request uuid,p_mode text,p_payload jsonb,p_action text default '',p_roll integer default null,p_lease uuid default null)
returns void language plpgsql security definer set search_path=public as $$
declare r realms; h realm_heroes; entry jsonb; delta integer; new_sheet jsonb; inv jsonb; cond jsonb;
begin
  select * into r from realms where id=p_realm for update;
  perform 1 from realm_private where realm_id=p_realm and lock_token=p_request and lock_nonce=p_lease and lock_until>now() for update;
  if not found then raise exception 'This Spirit request expired. Reload and retry.'; end if;
  perform 1 from realm_ai_requests where request_id=p_request and user_id=p_user and realm_id=p_realm and mode=p_mode and status='pending';
  if not found then raise exception 'Invalid Spirit request.'; end if;
  if p_mode='generate' then
    update realms set world=p_payload->'world',phase='ready',recap=p_payload->'world'->>'opening',
      state=jsonb_build_object('location',p_payload->'world'->'locations'->>0,'quests',p_payload->'world'->'quests','npcs','[]'::jsonb,'inventory','[]'::jsonb,'combat','None'),revision=revision+1 where id=p_realm;
    update realm_private set memory=p_payload->>'memory' where realm_id=p_realm;
    insert into realm_events(realm_id,kind,author,content,request_id) values(p_realm,'spirit','Spirit of the Realm',p_payload->'world'->>'opening',p_request);
  elsif p_mode='turn' then
    select * into h from realm_heroes where realm_id=p_realm and user_id=p_user;
    insert into realm_events(realm_id,user_id,kind,author,content,request_id) values(p_realm,p_user,'player',h.name,p_action,p_request);
    if p_roll is not null then
      insert into realm_events(realm_id,user_id,kind,author,content,request_id) values(p_realm,p_user,'dice',h.name,'d20: '||p_roll::text,p_request);
    end if;
    insert into realm_events(realm_id,kind,author,content,request_id) values(p_realm,'spirit','Spirit of the Realm',p_payload->>'narration',p_request);
    update realms set recap=p_payload->>'summary',state=p_payload->'state',revision=revision+1 where id=p_realm;
    update realm_private set memory=p_payload->>'private_memory' where realm_id=p_realm;
    -- Apply bounded, explicit resource changes only to currently present heroes.
    for entry in select * from jsonb_array_elements(coalesce(p_payload->'hero_updates','[]'::jsonb)) loop
      select hero.* into h from realm_heroes hero join realm_members m using(realm_id,user_id)
        where hero.realm_id=p_realm and hero.id::text=entry->>'hero_id' and m.is_present and m.last_seen_at>now()-interval '2 minutes';
      if h.id is null then continue; end if;
      new_sheet:=h.sheet;
      if new_sheet ? 'hp' then
        delta:=greatest(-100,least(100,coalesce((entry->>'hp_delta')::integer,0)));
        new_sheet:=jsonb_set(new_sheet,'{hp,current}',to_jsonb(greatest(0,least((new_sheet->'hp'->>'max')::integer,(new_sheet->'hp'->>'current')::integer+delta))));
      end if;
      inv:=coalesce(new_sheet->'inventory','[]'::jsonb);
      select coalesce(jsonb_agg(item),'[]'::jsonb) into inv from jsonb_array_elements(inv) item
        where not (coalesce(item->>'name',trim(both '"' from item::text)) in (select jsonb_array_elements_text(entry->'inventory_remove')));
      inv:=inv || coalesce(entry->'inventory_add','[]'::jsonb);
      new_sheet:=jsonb_set(new_sheet,'{inventory}',inv);
      cond:=coalesce(new_sheet->'conditions','[]'::jsonb);
      select coalesce(jsonb_agg(item),'[]'::jsonb) into cond from jsonb_array_elements(cond) item
        where not (trim(both '"' from item::text) in (select jsonb_array_elements_text(entry->'conditions_remove')));
      new_sheet:=jsonb_set(new_sheet,'{conditions}',cond || coalesce(entry->'conditions_add','[]'::jsonb));
      update realm_heroes set sheet=new_sheet where id=h.id;
    end loop;
  end if;
  update realm_ai_requests set status='done' where request_id=p_request;
  update realm_private set lock_token=null,lock_nonce=null,lock_until=null where realm_id=p_realm;
end $$;

create or replace function public.release_spirit(p_realm uuid,p_request uuid,p_lease uuid)
returns void language sql security definer set search_path=public as $$
  update realm_private set lock_token=null,lock_nonce=null,lock_until=null where realm_id=p_realm and lock_token=p_request and lock_nonce=p_lease;
$$;

-- Explicit grants: postgres functions otherwise default to PUBLIC execute.
revoke all on function public.create_realm(text,text,integer,text),public.join_realm(text,text),public.save_realm_answers(uuid,jsonb),public.save_realm_hero(uuid,text,jsonb),public.touch_realm(uuid,boolean,bigint) from public;
grant execute on function public.create_realm(text,text,integer,text),public.join_realm(text,text),public.save_realm_answers(uuid,jsonb),public.save_realm_hero(uuid,text,jsonb),public.touch_realm(uuid,boolean,bigint) to authenticated;
revoke all on function public.claim_spirit(uuid,uuid,text,uuid),public.finish_spirit(uuid,uuid,uuid,text,jsonb,text,integer,uuid),public.release_spirit(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function public.claim_spirit(uuid,uuid,text,uuid),public.finish_spirit(uuid,uuid,uuid,text,jsonb,text,integer,uuid),public.release_spirit(uuid,uuid,uuid) to service_role;

do $$ declare t text; begin
  foreach t in array array['realms','realm_members','realm_heroes','realm_events'] loop
    begin execute format('alter publication supabase_realtime add table public.%I',t);
    exception when duplicate_object then null; when undefined_object then null;
    end;
  end loop;
end $$;
