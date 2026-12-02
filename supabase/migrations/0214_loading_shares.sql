-- 0214: Zdieľanie a verzie plánu nakladania (doc_type 'loading'). Plán sa počíta v aplikácii; „Uložiť verziu“
-- pošle snímku (vozidlá, kusy s polohou, čo sa nezmestilo), server ju prečistí a uloží do doc_versions.
-- Príjemca odkazu vidí poslednú uloženú verziu. Práva ako pri akcii (events.view / events.edit).

-- Číslo v rozsahu, inak null.
create or replace function public.clean_num(_value jsonb, _min numeric, _max numeric)
returns numeric language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(_value) = 'number' and (_value #>> '{}')::numeric between _min and _max then round((_value #>> '{}')::numeric, 2) end
$$;

create or replace function public.clean_loading_plan(_plan jsonb)
returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object(
    'vehicles', coalesce((
      select jsonb_agg(jsonb_build_object(
        'name', left(coalesce(v ->> 'name', ''), 80),
        'length', public.clean_num(v -> 'length', 1, 5000),
        'width', public.clean_num(v -> 'width', 1, 1000),
        'height', public.clean_num(v -> 'height', 1, 1000),
        'payload_kg', public.clean_num(v -> 'payload_kg', 0, 100000),
        'weight_kg', coalesce(public.clean_num(v -> 'weight_kg', 0, 100000), 0),
        'obstacles', coalesce((
          select jsonb_agg(jsonb_build_object(
            'label', left(coalesce(o ->> 'label', ''), 40),
            'x', coalesce(public.clean_num(o -> 'x', 0, 5000), 0), 'y', coalesce(public.clean_num(o -> 'y', 0, 1000), 0), 'z', coalesce(public.clean_num(o -> 'z', 0, 1000), 0),
            'length', coalesce(public.clean_num(o -> 'length', 0, 5000), 0), 'width', coalesce(public.clean_num(o -> 'width', 0, 1000), 0), 'height', coalesce(public.clean_num(o -> 'height', 0, 1000), 0)))
          from (select o from jsonb_array_elements(case when jsonb_typeof(v -> 'obstacles') = 'array' then v -> 'obstacles' else '[]'::jsonb end) o limit 20) os
          where jsonb_typeof(o) = 'object'
        ), '[]'::jsonb),
        'placements', coalesce((
          select jsonb_agg(jsonb_build_object(
            'name', left(coalesce(p ->> 'name', ''), 120),
            'x', coalesce(public.clean_num(p -> 'x', 0, 5000), 0), 'y', coalesce(public.clean_num(p -> 'y', 0, 1000), 0), 'z', coalesce(public.clean_num(p -> 'z', 0, 1000), 0),
            'length', coalesce(public.clean_num(p -> 'length', 0, 5000), 0), 'width', coalesce(public.clean_num(p -> 'width', 0, 1000), 0), 'height', coalesce(public.clean_num(p -> 'height', 0, 1000), 0),
            'weight_kg', coalesce(public.clean_num(p -> 'weight_kg', 0, 100000), 0),
            'rotated', coalesce(p -> 'rotated' = 'true'::jsonb, false),
            'on', case when jsonb_typeof(p -> 'on') = 'string' then left(p ->> 'on', 120) end,
            'spot', case when p ->> 'spot' in ('cab', 'doors') then p ->> 'spot' end,
            'pinned', coalesce(p -> 'pinned' = 'true'::jsonb, false)) order by t.n)
          from (select p, n from jsonb_array_elements(case when jsonb_typeof(v -> 'placements') = 'array' then v -> 'placements' else '[]'::jsonb end) with ordinality as x(p, n) limit 400) t
          where jsonb_typeof(p) = 'object'
        ), '[]'::jsonb)) order by vt.n)
      from (select v, n from jsonb_array_elements(case when jsonb_typeof(_plan -> 'vehicles') = 'array' then _plan -> 'vehicles' else '[]'::jsonb end) with ordinality as x(v, n) limit 20) vt
      where jsonb_typeof(v) = 'object' and public.clean_num(v -> 'length', 1, 5000) is not null
        and public.clean_num(v -> 'width', 1, 1000) is not null and public.clean_num(v -> 'height', 1, 1000) is not null
    ), '[]'::jsonb),
    'unplaced', coalesce((
      select jsonb_agg(left(u #>> '{}', 160))
      from (select u from jsonb_array_elements(case when jsonb_typeof(_plan -> 'unplaced') = 'array' then _plan -> 'unplaced' else '[]'::jsonb end) u limit 200) us
      where jsonb_typeof(u) = 'string'
    ), '[]'::jsonb),
    'note', to_jsonb(left(coalesce(_plan ->> 'note', ''), 500)))
$$;
revoke execute on function public.clean_num(jsonb, numeric, numeric) from public, anon;
revoke execute on function public.clean_loading_plan(jsonb) from public, anon;
grant execute on function public.clean_num(jsonb, numeric, numeric) to authenticated;
grant execute on function public.clean_loading_plan(jsonb) to authenticated;

-- Uloží snímku plánu ako ďalšiu verziu.
create or replace function public.save_loading_version(_event_id uuid, _plan jsonb)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  _company uuid;
  _next integer;
begin
  select company_id into _company from public.events where id = _event_id;
  if _company is null or not public.can(_company, 'events.edit') then
    raise exception 'Akcia neexistuje alebo nemáte oprávnenie' using errcode = 'insufficient_privilege';
  end if;
  if _plan is null or jsonb_typeof(_plan) <> 'object' or pg_column_size(_plan) > 600000 then
    raise exception 'Plán nakladania je neplatný alebo príliš veľký' using errcode = 'check_violation';
  end if;
  select coalesce(max(version), 0) + 1 into _next from public.doc_versions where doc_type = 'loading' and doc_id = _event_id;
  insert into public.doc_versions (company_id, doc_type, doc_id, version, data)
  values (_company, 'loading', _event_id, _next, public.clean_loading_plan(_plan));
  return _next;
end;
$$;
revoke execute on function public.save_loading_version(uuid, jsonb) from public, anon;
grant execute on function public.save_loading_version(uuid, jsonb) to authenticated;

alter table public.doc_versions drop constraint if exists doc_versions_doc_type_check;
alter table public.doc_versions add constraint doc_versions_doc_type_check check (doc_type in ('rack', 'iolist', 'stageplot', 'synoptic', 'rfplan', 'siteplan', 'schedule', 'loading'));
alter table public.doc_shares drop constraint if exists doc_shares_doc_type_check;
alter table public.doc_shares add constraint doc_shares_doc_type_check check (doc_type in ('rack', 'iolist', 'stageplot', 'synoptic', 'rfplan', 'siteplan', 'schedule', 'loading'));

create or replace function public.can_view_doc(_company uuid, _doc_type text)
returns boolean language sql stable security definer set search_path = '' as $$
  select case when _doc_type = 'rack' then public.can(_company, 'racks.view') when _doc_type in ('iolist', 'stageplot', 'synoptic', 'rfplan', 'siteplan', 'schedule', 'loading') then public.can(_company, 'events.view') else false end
$$;

create or replace function public.doc_company_for_edit(_doc_type text, _doc_id uuid)
returns uuid language plpgsql stable security definer set search_path = '' as $$
declare
  _company uuid;
begin
  if _doc_type = 'rack' then
    select company_id into _company from public.rack_designs where id = _doc_id;
    if _company is not null and public.can(_company, 'racks.edit') then return _company; end if;
  elsif _doc_type in ('iolist', 'stageplot', 'synoptic', 'rfplan', 'siteplan', 'schedule', 'loading') then
    select company_id into _company from public.events where id = _doc_id;
    if _company is not null and public.can(_company, 'events.edit') then return _company; end if;
  end if;
  raise exception 'Dokument neexistuje alebo nemáte oprávnenie' using errcode = 'insufficient_privilege';
end;
$$;

create or replace function public.create_doc_share(_doc_type text, _doc_id uuid, _recipient text, _expires_on date default null)
returns text language plpgsql security definer set search_path = '' as $$
declare
  _company uuid := public.doc_company_for_edit(_doc_type, _doc_id);
  _token text := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
begin
  if char_length(trim(coalesce(_recipient, ''))) not between 1 and 80 then
    raise exception 'Zadajte príjemcu (max 80 znakov)' using errcode = 'check_violation';
  end if;
  if _expires_on is not null and _expires_on < current_date then
    raise exception 'Platnosť musí byť dnes alebo neskôr' using errcode = 'check_violation';
  end if;
  if not exists (select 1 from public.doc_versions where doc_type = _doc_type and doc_id = _doc_id) then
    if _doc_type = 'iolist' then
      perform public.save_iolist_version(_doc_id);
    elsif _doc_type = 'schedule' then
      perform public.save_schedule_version(_doc_id);
    elsif _doc_type = 'loading' then
      raise exception 'Najprv uložte verziu plánu nakladania' using errcode = 'check_violation';
    elsif _doc_type = 'stageplot' then
      raise exception 'Najprv uložte stage plán' using errcode = 'check_violation';
    elsif _doc_type = 'synoptic' then
      raise exception 'Najprv uložte synoptiku' using errcode = 'check_violation';
    elsif _doc_type = 'rfplan' then
      raise exception 'Najprv uložte HF plán' using errcode = 'check_violation';
    elsif _doc_type = 'siteplan' then
      raise exception 'Najprv uložte site plán' using errcode = 'check_violation';
    else
      raise exception 'Najprv uložte osadenie racku' using errcode = 'check_violation';
    end if;
  end if;
  insert into public.doc_shares (company_id, doc_type, doc_id, recipient, token, expires_on)
  values (_company, _doc_type, _doc_id, trim(_recipient), _token, _expires_on);
  return _token;
end;
$$;

create or replace function public.shared_doc_data(_doc_type text, _data jsonb)
returns jsonb language sql immutable set search_path = '' as $$
  select case _doc_type
    when 'rack' then jsonb_build_object(
      'rack', jsonb_build_object(
        'name', _data #> '{rack,name}', 'rack_type', _data #> '{rack,rack_type}', 'units', _data #> '{rack,units}',
        'depth_mm', _data #> '{rack,depth_mm}', 'rails', _data #> '{rack,rails}', 'note', _data #> '{rack,note}'),
      'slots', coalesce((
        select jsonb_agg(jsonb_build_object(
          'side', x -> 'side', 'bottom_u', x -> 'bottom_u', 'height_u', x -> 'height_u', 'width', x -> 'width', 'col', x -> 'col',
          'equipment_id', x -> 'equipment_id', 'catalog_id', x -> 'catalog_id', 'accessory', x -> 'accessory', 'label', x -> 'label',
          'weight_kg', x -> 'weight_kg', 'power_w', x -> 'power_w') order by t.n)
        from jsonb_array_elements(coalesce(_data -> 'slots', '[]'::jsonb)) with ordinality as t(x, n)
      ), '[]'::jsonb),
      -- Prepojenia (od 0208): sloty podľa poradia v osadení, prečistené rovnako ako pri uložení.
      'links', public.rack_clean_links(
        case when jsonb_typeof(_data #> '{rack,links}') = 'array' then _data #> '{rack,links}' else '[]'::jsonb end,
        jsonb_array_length(coalesce(_data -> 'slots', '[]'::jsonb))))
    when 'stageplot' then jsonb_build_object(
      'plot', jsonb_build_object('width_m', _data #> '{plot,width_m}', 'depth_m', _data #> '{plot,depth_m}', 'note', _data #> '{plot,note}'),
      'items', public.clean_stage_items(coalesce(_data -> 'items', '[]'::jsonb)),
      'inputs', coalesce((
        select jsonb_agg(jsonb_build_object('channel', x -> 'channel', 'name', x -> 'name'))
        from jsonb_array_elements(coalesce(_data -> 'inputs', '[]'::jsonb)) x
      ), '[]'::jsonb))
    when 'synoptic' then jsonb_build_object(
      'nodes', public.clean_synoptic_nodes(coalesce(_data -> 'nodes', '[]'::jsonb)) ,
      'links', public.clean_synoptic_links(coalesce(_data -> 'links', '[]'::jsonb)),
      'note', coalesce(_data -> 'note', '""'::jsonb))
    when 'rfplan' then jsonb_build_object(
      'channels', public.clean_rf_channels(coalesce(_data -> 'channels', '[]'::jsonb)),
      'settings', public.clean_rf_settings(coalesce(_data -> 'settings', '{}'::jsonb)),
      'excluded_tv', public.clean_rf_tv(coalesce(_data -> 'excluded_tv', '[]'::jsonb)),
      'place', coalesce(_data -> 'place', '""'::jsonb),
      'note', coalesce(_data -> 'note', '""'::jsonb))
    when 'siteplan' then jsonb_build_object(
      'view', public.clean_site_view(coalesce(_data -> 'view', '{}'::jsonb)),
      'markers', public.clean_site_markers(coalesce(_data -> 'markers', '[]'::jsonb)),
      'routes', public.clean_site_routes(coalesce(_data -> 'routes', '[]'::jsonb)),
      'note', coalesce(_data -> 'note', '""'::jsonb))
    when 'loading' then public.clean_loading_plan(_data)
    when 'schedule' then jsonb_build_object(
      'items', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', x -> 'id', 'day', x -> 'day', 'starts_at', x -> 'starts_at', 'ends_at', x -> 'ends_at', 'stage', x -> 'stage',
          'kind', x -> 'kind', 'title', x -> 'title', 'note', x -> 'note'))
        from jsonb_array_elements(coalesce(_data -> 'items', '[]'::jsonb)) x
      ), '[]'::jsonb))
    else jsonb_build_object(
      'inputs', coalesce((
        select jsonb_agg(jsonb_build_object(
          'channel', x -> 'channel', 'name', x -> 'name', 'source', x -> 'source', 'equipment_id', x -> 'equipment_id',
          'stagebox', x -> 'stagebox', 'stagebox_input', x -> 'stagebox_input', 'phantom', x -> 'phantom', 'stand', x -> 'stand',
          'insert_note', x -> 'insert_note', 'color', x -> 'color', 'note', x -> 'note'))
        from jsonb_array_elements(coalesce(_data -> 'inputs', '[]'::jsonb)) x
      ), '[]'::jsonb),
      'outputs', coalesce((
        select jsonb_agg(jsonb_build_object(
          'number', x -> 'number', 'name', x -> 'name', 'kind', x -> 'kind', 'mix', x -> 'mix', 'destination', x -> 'destination',
          'equipment_id', x -> 'equipment_id', 'stereo', x -> 'stereo', 'note', x -> 'note'))
        from jsonb_array_elements(coalesce(_data -> 'outputs', '[]'::jsonb)) x
      ), '[]'::jsonb))
  end
$$;
