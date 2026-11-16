-- Allow independently uploaded banner and portrait images on existing projects.
create or replace function public.save_realm_hero(p_realm uuid,p_name text,p_sheet jsonb)
returns void language plpgsql security definer set search_path=public as $$
declare item jsonb; hp jsonb; rules text; image_key text; image_url text;
begin
  perform 1 from realms where id=p_realm and phase='ready' and is_realm_member(id) for update;
  if not found then raise exception 'Join a generated realm first.'; end if;
  if length(p_sheet::text)>400000 or jsonb_typeof(p_sheet)<>'object' or trim(coalesce(p_sheet->'identity'->>'name',''))<>trim(p_name) then raise exception 'Invalid character sheet.'; end if;
  foreach image_key in array array['avatarUrl','bannerUrl'] loop
    if p_sheet->'identity' ? image_key then
      image_url:=p_sheet->'identity'->>image_key;
      if jsonb_typeof(p_sheet->'identity'->image_key) is distinct from 'string' or length(image_url)>(case when image_key='avatarUrl' then 90000 else 180000 end)
        or (image_url<>'' and not (image_url ~* '^https://[^[:space:]]+$' or image_url ~* '^data:image/(png|jpeg|webp);base64,[a-z0-9+/]+=*$')) then raise exception 'Invalid character image.'; end if;
    end if;
  end loop;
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
create or replace function public.customize_realm_hero(p_realm uuid,p_customization jsonb)
returns jsonb language plpgsql security definer set search_path=public as $$
declare h realm_heroes; ident jsonb; k text; v jsonb; allowed jsonb := '{"banner":["forest","ember","moon","ocean"],"sigil":["sun","moon","leaf","sword","star","rune"],"accent":["sage","copper","violet","blue"]}'; looks jsonb := '{"skinTone":["warm","deep","fair","olive","ashen"],"hairColor":["brown","black","silver","red","gold"],"hairStyle":["short","long","braided","shaved"],"outfit":["armor","cloak","robes"]}'; lk text; lv jsonb;
begin
  perform 1 from realms where id=p_realm and is_realm_member(id) for update;
  if not found then raise exception 'Realm membership required.'; end if;
  if exists(select 1 from realm_private where realm_id=p_realm and lock_until>now()) then raise exception 'The Spirit is working. Try again shortly.'; end if;
  select * into h from realm_heroes where realm_id=p_realm and user_id=auth.uid() for update;
  if not found then raise exception 'Create your character first.'; end if;
  if jsonb_typeof(p_customization) is distinct from 'object' then raise exception 'Invalid customization.'; end if;
  ident := coalesce(h.sheet->'identity','{}');
  for k,v in select * from jsonb_each(p_customization) loop
    if allowed ? k then
      if jsonb_typeof(v)<>'string' or not (allowed->k @> jsonb_build_array(v)) then raise exception 'Invalid %.',k; end if;
    elsif k in ('appearance','title','avatarUrl','bannerUrl') then
      if jsonb_typeof(v)<>'string' or length(v#>>'{}')>(case k when 'title' then 80 when 'avatarUrl' then 90000 when 'bannerUrl' then 180000 else 2000 end) then raise exception 'Invalid %.',k; end if;
      if k in ('avatarUrl','bannerUrl') and v#>>'{}'<>'' and not ((v#>>'{}') ~* '^https://[^[:space:]]+$' or (v#>>'{}') ~* '^data:image/(png|jpeg|webp);base64,[a-z0-9+/]+=*$') then raise exception 'Invalid avatar URL.'; end if;
      v := to_jsonb(trim(v#>>'{}'));
    elsif k='look' then
      if jsonb_typeof(v)<>'object' then raise exception 'Invalid portrait choices.'; end if;
      for lk,lv in select * from jsonb_each(v) loop
        if not (looks ? lk) or jsonb_typeof(lv)<>'string' or not (looks->lk @> jsonb_build_array(lv)) then raise exception 'Invalid portrait choice.'; end if;
      end loop;
      v := coalesce(ident->'look','{}') || v;
    else continue;
    end if;
    ident := jsonb_set(ident,array[k],v,true);
  end loop;
  if length(jsonb_set(h.sheet,'{identity}',ident,true)::text)>400000 then raise exception 'Character sheet is too large.'; end if;
  update realm_heroes set sheet=jsonb_set(sheet,'{identity}',ident,true) where id=h.id returning * into h;
  return to_jsonb(h);
end $$;

revoke all on function public.save_realm_hero(uuid,text,jsonb),public.customize_realm_hero(uuid,jsonb) from public,anon;
grant execute on function public.save_realm_hero(uuid,text,jsonb),public.customize_realm_hero(uuid,jsonb) to authenticated;

