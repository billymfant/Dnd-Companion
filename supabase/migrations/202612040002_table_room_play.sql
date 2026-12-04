begin;

-- The same check as manage_live_table's 'publish'. Called only from definer functions.
create function public.valid_player_view(p_view jsonb)
returns boolean language sql immutable security definer set search_path = '' as $$
  select coalesce(not (
    p_view is null or jsonb_typeof(p_view) <> 'object' or pg_column_size(p_view) > 65536
    or coalesce(p_view->>'kind', '') not in ('scene', 'board')
    or jsonb_typeof(p_view->'title') is distinct from 'string'
    or p_view - array['kind', 'campaignTitle', 'title', 'readAloud', 'picture', 'board', 'boardState'] <> '{}'::jsonb
  ), false);
$$;

-- The parts of a shared sheet every reader relies on. Pictures travel inside the sheet only,
-- never as a link to another site. Called only from definer functions; granted to nobody.
create function public.valid_room_sheet(p_sheet jsonb)
returns boolean language sql immutable security definer set search_path = '' as $$
  select coalesce(
    jsonb_typeof(p_sheet) = 'object'
    and jsonb_typeof(p_sheet->'identity') = 'object'
    and jsonb_typeof(p_sheet->'identity'->'name') = 'string'
    and char_length(btrim(p_sheet->'identity'->>'name')) between 1 and 80
    and coalesce(jsonb_typeof(p_sheet->'conditions'), 'null') in ('null', 'array')
    and coalesce(jsonb_typeof(p_sheet->'hp'), 'null') in ('null', 'object')
    and (select bool_and(
          coalesce(jsonb_typeof(p_sheet->'identity'->key), 'null') = 'null'
          or (jsonb_typeof(p_sheet->'identity'->key) = 'string'
              and (p_sheet->'identity'->>key = '' or starts_with(p_sheet->'identity'->>key, 'data:image/'))))
        from unnest(array['avatarUrl', 'bannerUrl']) key),
  false);
$$;

-- Owner only.
create function public.manage_table_room(p_room uuid, p_action text, p_arg jsonb default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  owner uuid := auth.uid();
  target uuid;
begin
  perform 1 from public.table_rooms where id = p_room and owner_id = owner for update;
  if owner is null or not found then
    raise exception 'Table unavailable.';
  end if;
  case p_action
    when 'new_invite' then
      update public.table_rooms set invite_token = gen_random_uuid(), invite_expires = now() + interval '7 days'
      where id = p_room;
    when 'start' then
      update public.table_rooms set playing = true where id = p_room;
    when 'lobby' then
      update public.table_rooms set playing = false where id = p_room;
    when 'share_sheets' then
      if jsonb_typeof(p_arg) is distinct from 'boolean' then
        raise exception 'Table unavailable.';
      end if;
      update public.table_rooms set share_sheets = (p_arg #>> '{}')::boolean where id = p_room;
    when 'publish' then
      if public.valid_player_view(p_arg) is not true then
        raise exception 'Invalid player view.' using errcode = '22023';
      end if;
      update public.table_rooms set player_view = p_arg where id = p_room;
    when 'remove_member' then
      if jsonb_typeof(p_arg) is distinct from 'string' then
        raise exception 'Table unavailable.';
      end if;
      begin
        target := (p_arg #>> '{}')::uuid;
      exception when invalid_text_representation then
        raise exception 'Table unavailable.';
      end;
      delete from public.table_room_members where room_id = p_room and user_id = target;
      if not found then return; end if;
      -- The old link would let them straight back in, so it is replaced with the removal.
      update public.table_rooms set invite_token = gen_random_uuid(), invite_expires = now() + interval '7 days'
      where id = p_room;
      update public.campaign_characters set player_id = null
      where room_id = p_room and player_id = target and status = 'accepted';
      delete from public.campaign_characters
      where room_id = p_room and player_id = target and status = 'offered';
    when 'delete' then
      delete from public.table_rooms where id = p_room;
    else
      raise exception 'Table unavailable.';
  end case;
end;
$$;

-- The room comes from the hero row; owner and member actions are authorised separately.
create function public.manage_room_hero(p_hero uuid, p_action text, p_user uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := auth.uid();
  hero public.campaign_characters%rowtype;
  room public.table_rooms%rowtype;
begin
  select * into hero from public.campaign_characters where id = p_hero and room_id is not null;
  if caller is null or not found then
    raise exception 'Table unavailable.';
  end if;
  select * into room from public.table_rooms where id = hero.room_id for update;
  if not found then
    raise exception 'Table unavailable.';
  end if;
  -- Judge every action on the row as it is now that the room is locked.
  select * into hero from public.campaign_characters where id = p_hero and room_id = room.id for update;
  if not found then
    raise exception 'Table unavailable.';
  end if;

  if room.owner_id = caller then
    case p_action
      when 'assign' then
        perform 1 from public.table_room_members where room_id = room.id and user_id = p_user for share;
        if p_user is null or not found then
          raise exception 'That player is not at this table.';
        end if;
        if exists (select 1 from public.campaign_characters where room_id = room.id and player_id = p_user) then
          raise exception 'That player already has a hero at this table.';
        end if;
        begin
          update public.campaign_characters set player_id = p_user
          where id = p_hero and player_id is null and status = 'accepted';
          if not found then raise exception 'That hero is already taken.'; end if;
        exception when unique_violation then
          raise exception 'That player already has a hero at this table.';
        end;
      when 'free' then
        update public.campaign_characters set player_id = null where id = p_hero and status = 'accepted';
        if not found then raise exception 'This action is unavailable for that character.'; end if;
      when 'award' then
        update public.campaign_characters set level_awarded = true, revision = revision + 1
        where id = p_hero and status = 'accepted' and (sheet->>'level')::integer < 20 and not level_awarded;
        if not found then raise exception 'This action is unavailable for that character.'; end if;
      when 'accept' then
        update public.campaign_characters set status = 'accepted' where id = p_hero and status = 'offered';
        if not found then raise exception 'This action is unavailable for that character.'; end if;
      when 'decline' then
        delete from public.campaign_characters where id = p_hero and status = 'offered';
        if not found then raise exception 'This action is unavailable for that character.'; end if;
      else
        raise exception 'Table unavailable.';
    end case;
    return;
  end if;

  -- Members only from here. The share lock keeps a concurrent removal from leaving a hero held.
  perform 1 from public.table_room_members where room_id = room.id and user_id = caller for share;
  if not found then
    raise exception 'Table unavailable.';
  end if;
  case p_action
    when 'take' then
      begin
        update public.campaign_characters set player_id = caller
        where id = p_hero and player_id is null and status = 'accepted';
        if not found then raise exception 'That hero is already taken.'; end if;
      exception when unique_violation then
        raise exception 'You already have a hero at this table.';
      end;
    when 'release' then
      if hero.player_id is distinct from caller or hero.status <> 'accepted' then
        raise exception 'This action is unavailable for that character.';
      end if;
      if room.playing then
        raise exception 'Only the DM can change heroes once play has started.';
      end if;
      update public.campaign_characters set player_id = null
      where id = p_hero and player_id = caller and status = 'accepted';
      if not found then raise exception 'This action is unavailable for that character.'; end if;
    else
      raise exception 'This action is unavailable for that character.';
  end case;
end;
$$;

-- A member without a hero offers one; it stays private to them and the DM until accepted.
create function public.offer_room_hero(p_room uuid, p_sheet jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := auth.uid();
  room public.table_rooms%rowtype;
  result uuid;
begin
  select * into room from public.table_rooms where id = p_room for update;
  if caller is null or not found then
    raise exception 'Table unavailable.';
  end if;
  perform 1 from public.table_room_members where room_id = p_room and user_id = caller for share;
  if not found then
    raise exception 'Table unavailable.';
  end if;
  if exists (select 1 from public.campaign_characters where room_id = p_room and player_id = caller) then
    raise exception 'You already have a hero at this table.';
  end if;
  if (select count(*) from public.campaign_characters where room_id = p_room) >= 50 then
    raise exception 'A table holds up to 50 heroes.';
  end if;
  -- The same shape the table's check enforces, refused with a readable message.
  if p_sheet is null or jsonb_typeof(p_sheet) <> 'object' then
    raise exception 'That character cannot be offered.';
  end if;
  if pg_column_size(p_sheet) > 262144 then
    raise exception 'That character is too large to share. Remove its portrait or banner and try again.';
  end if;
  if coalesce(p_sheet->>'level', '') !~ '^([1-9]|1[0-9]|20)$' or public.valid_room_sheet(p_sheet) is not true then
    raise exception 'That character cannot be offered.';
  end if;
  insert into public.campaign_characters (owner_id, room_id, run_id, hero_id, campaign_title, player_id, status, sheet)
  values (room.owner_id, p_room, null, gen_random_uuid(), room.campaign_title, caller, 'offered', p_sheet)
  returning id into result;
  return result;
end;
$$;

-- Same body as 2026-12-03, limited to accepted heroes in a room, with the shared-sheet check.
drop function public.save_campaign_character(uuid, integer, jsonb);
create function public.save_campaign_character(p_id uuid, p_revision integer, p_sheet jsonb)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  hero public.campaign_characters%rowtype;
  old_level integer;
  new_level integer;
begin
  select * into hero from public.campaign_characters
  where id = p_id and room_id is not null and status = 'accepted'
    and (owner_id = auth.uid() or player_id = auth.uid()) for update;
  if not found then raise exception 'Character unavailable.'; end if;
  if hero.revision <> p_revision then raise exception 'The character changed. Review the latest sheet and try again.' using errcode = '40001'; end if;
  if public.valid_room_sheet(p_sheet) is not true then
    raise exception 'That character sheet cannot be saved.';
  end if;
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

revoke all on function public.valid_player_view(jsonb), public.valid_room_sheet(jsonb) from public, anon, authenticated;
revoke all on function public.manage_table_room(uuid, text, jsonb), public.manage_room_hero(uuid, text, uuid),
  public.offer_room_hero(uuid, jsonb), public.save_campaign_character(uuid, integer, jsonb) from public, anon, authenticated;
grant execute on function public.manage_table_room(uuid, text, jsonb), public.manage_room_hero(uuid, text, uuid),
  public.offer_room_hero(uuid, jsonb), public.save_campaign_character(uuid, integer, jsonb) to authenticated;

commit;
