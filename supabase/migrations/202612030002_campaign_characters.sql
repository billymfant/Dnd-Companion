create table public.campaign_characters (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  run_id uuid not null,
  hero_id uuid not null,
  campaign_title text not null,
  player_id uuid references auth.users(id) on delete set null,
  invite_token uuid unique,
  invite_expires timestamptz,
  sheet jsonb not null,
  revision integer not null default 1,
  level_awarded boolean not null default false,
  unique (owner_id, run_id, hero_id),
  check (jsonb_typeof(sheet) = 'object' and pg_column_size(sheet) <= 262144
     and (sheet->>'level')::integer between 1 and 20 and sheet->>'level' is not null)
);

alter table public.campaign_characters enable row level security;
revoke all on public.campaign_characters from public, anon, authenticated;

create function public.seed_campaign_characters(p_run uuid, p_title text, p_party jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or jsonb_typeof(p_party) is distinct from 'array' or jsonb_array_length(p_party) > 50 then
    raise exception 'Could not register this party.';
  end if;
  insert into public.campaign_characters (owner_id, run_id, hero_id, campaign_title, sheet)
  select auth.uid(), p_run, (entry->>'id')::uuid, left(p_title, 200), entry->'sheet'
  from jsonb_array_elements(p_party) entry
  on conflict (owner_id, run_id, hero_id) do nothing;
end;
$$;

create function public.list_campaign_characters(p_run uuid default null)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', id, 'run_id', run_id, 'hero_id', hero_id, 'campaign_title', campaign_title, 'claimed', player_id is not null,
    'sheet', sheet, 'revision', revision, 'level_awarded', level_awarded
  ) order by sheet->'identity'->>'name'), '[]'::jsonb)
  from public.campaign_characters
  where (p_run is null and player_id = auth.uid())
     or (p_run is not null and run_id = p_run and owner_id = auth.uid());
$$;

create function public.manage_campaign_character(p_id uuid, p_action text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  result uuid;
begin
  if p_action = 'claim' then
    update public.campaign_characters set player_id = auth.uid(), invite_token = null, invite_expires = null
    where invite_token = p_id and player_id is null and invite_expires > now()
      and auth.uid() is not null and auth.uid() <> owner_id returning id into result;
  elsif p_action = 'invite' then
    update public.campaign_characters set invite_token = gen_random_uuid(), invite_expires = now() + interval '7 days'
    where id = p_id and owner_id = auth.uid() and player_id is null returning invite_token into result;
  elsif p_action = 'award' then
    update public.campaign_characters set level_awarded = true, revision = revision + 1
    where id = p_id and owner_id = auth.uid() and (sheet->>'level')::integer < 20 and not level_awarded
    returning id into result;
  end if;
  if result is null then raise exception 'This action is unavailable for that character.'; end if;
  return result;
end;
$$;

create function public.save_campaign_character(p_id uuid, p_revision integer, p_sheet jsonb)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  hero public.campaign_characters%rowtype;
  old_level integer;
  new_level integer;
begin
  select * into hero from public.campaign_characters
  where id = p_id and (owner_id = auth.uid() or player_id = auth.uid()) for update;
  if not found then raise exception 'Character unavailable.'; end if;
  if hero.revision <> p_revision then raise exception 'The character changed. Review the latest sheet and try again.' using errcode = '40001'; end if;
  old_level := (hero.sheet->>'level')::integer;
  new_level := (p_sheet->>'level')::integer;
  if new_level is null or new_level not between 1 and 20 or
    (new_level <> old_level and (new_level <> old_level + 1 or not hero.level_awarded)) or
    p_sheet->>'premadeId' is distinct from hero.sheet->>'premadeId' or
    p_sheet->'identity'->>'classKey' is distinct from hero.sheet->'identity'->>'classKey' then
    raise exception 'Invalid campaign character or advancement.';
  end if;
  update public.campaign_characters set sheet = p_sheet, revision = revision + 1,
    level_awarded = hero.level_awarded and new_level = old_level where id = p_id;
  return p_revision + 1;
end;
$$;

revoke all on function public.seed_campaign_characters(uuid,text,jsonb), public.list_campaign_characters(uuid),
  public.manage_campaign_character(uuid,text), public.save_campaign_character(uuid,integer,jsonb) from public, anon, authenticated;
grant execute on function public.seed_campaign_characters(uuid,text,jsonb), public.list_campaign_characters(uuid),
  public.manage_campaign_character(uuid,text), public.save_campaign_character(uuid,integer,jsonb) to authenticated;
