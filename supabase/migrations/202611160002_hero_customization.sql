-- Scoped presentation and equipment changes. Lock the realm before the hero,
-- matching finish_spirit so narration can never overwrite a concurrent edit.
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
    elsif k in ('appearance','title','avatarUrl') then
      if jsonb_typeof(v)<>'string' or length(v#>>'{}')>(case k when 'title' then 80 when 'avatarUrl' then 90000 else 2000 end) then raise exception 'Invalid %.',k; end if;
      if k='avatarUrl' and v#>>'{}'<>'' and not ((v#>>'{}') ~* '^https://' or (v#>>'{}') ~* '^data:image/(png|jpeg|webp);base64,[a-z0-9+/]+=*$') then raise exception 'Invalid avatar URL.'; end if;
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
  update realm_heroes set sheet=jsonb_set(sheet,'{identity}',ident,true) where id=h.id returning * into h;
  return to_jsonb(h);
end $$;

create or replace function public.equip_realm_item(p_realm uuid,p_item_id text,p_equipped boolean)
returns jsonb language plpgsql security definer set search_path=public as $$
declare h realm_heroes; inv jsonb:='[]'; entry jsonb; target jsonb; slot text; key text; idx integer:=0; dex integer; con integer; wis integer; ac integer; base integer; cap integer; body boolean:=false; shield boolean:=false; cls text; hands_available integer:=1; armors jsonb:='{"padded":[11,null,8],"leather":[11,null,10],"studded-leather":[12,null,13],"hide":[12,2,12],"chain-shirt":[13,2,20],"scale-mail":[14,2,45],"breastplate":[14,2,20],"half-plate":[15,2,40],"ring-mail":[14,0,40],"chain-mail":[16,0,55],"splint":[17,0,60],"plate":[18,0,65],"shield":[2,0,6]}'; armor_key text;
begin
  perform 1 from realms where id=p_realm and is_realm_member(id) for update;
  if not found then raise exception 'Realm membership required.'; end if;
  if exists(select 1 from realm_private where realm_id=p_realm and lock_until>now()) then raise exception 'The Spirit is working. Try again shortly.'; end if;
  select * into h from realm_heroes where realm_id=p_realm and user_id=auth.uid() for update;
  if not found then raise exception 'Create your character first.'; end if;
  if p_equipped is null or p_item_id is null then raise exception 'Invalid equipment choice.'; end if;
  for entry in select value from jsonb_array_elements(coalesce(h.sheet->'inventory','[]')) loop
    if jsonb_typeof(entry)='string' then entry:=jsonb_build_object('name',entry#>>'{}'); end if;
    entry:=jsonb_build_object('id','item-'||idx,'qty',1,'weight',0,'type','utility','slot','pack','equipped',false,'desc','An item collected during your adventure.') || entry;
    armor_key:=case when armors ? (entry->>'id') then entry->>'id' when armors ? (entry#>>'{armor,key}') then entry#>>'{armor,key}' when lower(entry->>'name')='wooden shield' then 'shield' else replace(regexp_replace(lower(entry->>'name'),' armor$',''),' ','-') end;
    key:=replace(lower(entry->>'name'),'short sword','shortsword');
    -- Armor metadata supplied in a sheet is never authoritative.
    entry:=entry-'armor';
    if armors ? armor_key then
      entry:=entry || jsonb_build_object('type','armor','slot',case when armor_key='shield' then 'shield' else 'body' end,'armor',case when armor_key='shield' then '{"bonus":2}'::jsonb else jsonb_build_object('base',armors->armor_key->0,'dexCap',armors->armor_key->1) end);
      if coalesce((entry->>'weight')::numeric,0)<=0 then entry:=entry||jsonb_build_object('weight',armors->armor_key->2); end if;
    elsif key in ('dagger','quarterstaff','longsword','greataxe','mace','shortbow','rapier','shortsword','scimitar','handaxe','light crossbow','longbow') then
      entry:=entry || jsonb_build_object('type','weapon','slot',case when key in ('greataxe','shortbow','light crossbow','longbow') then 'hands' else 'hand' end);
      if coalesce((entry->>'weight')::numeric,0)<=0 then entry:=entry||jsonb_build_object('weight',case key when 'dagger' then 1 when 'quarterstaff' then 4 when 'longsword' then 3 when 'greataxe' then 7 when 'mace' then 4 when 'scimitar' then 3 when 'light crossbow' then 5 else 2 end); end if;
    end if;
    if entry->>'id'=p_item_id then target:=entry; end if;
    inv:=inv||jsonb_build_array(entry); idx:=idx+1;
  end loop;
  if target is null or coalesce((target->>'qty')::numeric,0)<1 then raise exception 'That item is not available.'; end if;
  slot:=target->>'slot';
  if slot not in ('body','shield','hand','hands') then raise exception 'That item cannot be equipped.'; end if;
  if slot='hand' and exists(select 1 from jsonb_array_elements(inv) e where e->>'slot'='shield' and e->'equipped'='true') then hands_available:=0; end if;
  dex:=floor((coalesce((h.sheet#>>'{abilities,scores,dexterity}')::numeric,10)-10)/2);
  con:=floor((coalesce((h.sheet#>>'{abilities,scores,constitution}')::numeric,10)-10)/2);
  wis:=floor((coalesce((h.sheet#>>'{abilities,scores,wisdom}')::numeric,10)-10)/2);
  cls:=coalesce(h.sheet#>>'{identity,classKey}',lower(h.sheet->>'class'));
  h.sheet:=jsonb_set(h.sheet,'{inventory}','[]');
  for entry in select value from jsonb_array_elements(inv) loop
    if entry->>'id'=p_item_id then entry:=entry||jsonb_build_object('equipped',p_equipped);
    elsif p_equipped then
      if (slot in ('body','shield') and entry->>'slot'=slot)
         or (slot='hands' and entry->>'slot' in ('hand','hands','shield'))
         or (slot in ('hand','shield') and entry->>'slot'='hands') then entry:=entry||'{"equipped":false}';
      elsif slot in ('hand','shield') and entry->>'slot'='hand' and entry->'equipped'='true' then
        if hands_available>0 then hands_available:=hands_available-1;
        else entry:=entry||'{"equipped":false}'; end if;
      end if;
    end if;
    if entry->'equipped'='true' then
      if entry->>'slot'='shield' and entry ? 'armor' then shield:=true;
      elsif entry->>'slot'='body' and entry ? 'armor' then
        body:=true; base:=(entry#>>'{armor,base}')::integer;
        cap:=case when entry#>>'{armor,dexCap}' is null then dex when entry#>>'{armor,dexCap}'='0' then 0 else least((entry#>>'{armor,dexCap}')::integer,dex) end;
      end if;
    end if;
    h.sheet:=jsonb_set(h.sheet,'{inventory}',(h.sheet->'inventory')||jsonb_build_array(entry));
  end loop;
  if exists(select 1 from jsonb_array_elements(h.sheet->'inventory') e where e->>'slot'='hands' and e->'equipped'='true') then shield:=false; end if;
  ac:=case when body then base+cap else 10+dex+case when cls='barbarian' then con when cls='monk' and not shield then wis else 0 end end+case when shield then 2 else 0 end;
  if h.sheet->>'ruleset' is distinct from 'story' then h.sheet:=jsonb_set(h.sheet,'{ac}',to_jsonb(ac)); end if;
  update realm_heroes set sheet=h.sheet where id=h.id returning * into h;
  return to_jsonb(h);
end $$;
revoke all on function public.customize_realm_hero(uuid,jsonb),public.equip_realm_item(uuid,text,boolean) from public,anon;
grant execute on function public.customize_realm_hero(uuid,jsonb),public.equip_realm_item(uuid,text,boolean) to authenticated;
