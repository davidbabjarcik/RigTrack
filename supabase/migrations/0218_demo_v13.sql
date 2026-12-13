-- RigTrack 13.16: demo firma doplnená o funkcie 12.18–13.15 – viac počítadiel hodín, firmvér, pravidlá ukladania case
-- a poradie nakladania, zostava pultu X32, rozpisky elektriny (Socapex a antoník), MAC / IP adresy techniky
-- s pravidlami siete a vec, ktorá na akcii nešla. Vymyslené údaje; spustí sa raz na firmu (podľa sledovaného firmvéru).

create or replace function public.seed_demo_v13(_company uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  _event record;
  _past record;
  _audio record;
  _light record;
  _lights jsonb;
  _cases uuid[];
  _model uuid;
begin
  if exists (select 1 from public.firmware_models where company_id = _company) then
    return;
  end if;

  -- Akcia s input listom (festival z dema), inak najnovšia akcia.
  select e.id, e.starts_on into _event from public.events e
  where e.company_id = _company and e.kind = 'event' and exists (select 1 from public.event_patch p where p.event_id = e.id)
  order by e.starts_on desc limit 1;
  if _event.id is null then
    select e.id, e.starts_on into _event from public.events e where e.company_id = _company and e.kind = 'event' order by e.starts_on desc limit 1;
  end if;

  -- Firmvér: sledovaný model zvuku s verziou pri technike (stránku výrobcu si firma doplní sama).
  select id, manufacturer, model, quantity into _audio from public.equipment
  where company_id = _company and kind = 'audio' and deleted_at is null and manufacturer <> '' and model <> '' order by name limit 1;
  if _audio.id is not null then
    insert into public.firmware_models (company_id, manufacturer, model, latest_version, url, note)
    values (_company, _audio.manufacturer, _audio.model, '4.13', '', 'Ukážka – po aktualizácii zapíšte verziu pri technike.')
    returning id into _model;
    insert into public.equipment_firmware (company_id, equipment_id, unit, version) values (_company, _audio.id, 0, '4.11')
    on conflict do nothing;
  else
    insert into public.firmware_models (company_id, manufacturer, model, latest_version, url, note)
    values (_company, 'Ukážka Audio', 'RX-4', '2.9.0', '', 'Ukážka – sledovaný model.');
  end if;

  -- Svetlo s dvoma počítadlami (beh hlavy a výbojka) a odčítaniami.
  select id into _light from public.equipment where company_id = _company and kind = 'light' and deleted_at is null order by name limit 1;
  if _light.id is not null then
    update public.equipment
       set attributes = attributes || jsonb_build_object('trackHours', true, 'hoursLabel', 'Beh hlavy', 'hourCounters', jsonb_build_array('Výbojka')),
           hours_interval_months = coalesce(hours_interval_months, 3)
     where id = _light.id;
    insert into public.equipment_hour_readings (company_id, equipment_id, read_on, hours, note, counter) values
      (_company, _light.id, current_date - 90, 1180, '', ''),
      (_company, _light.id, current_date - 90, 410, '', 'Výbojka'),
      (_company, _light.id, current_date - 10, 1342, 'po festivale', ''),
      (_company, _light.id, current_date - 10, 572, 'po festivale', 'Výbojka');
  end if;

  -- MAC a IP pri technike zvuku a svetla; sieť DEMO-FOH má vlastné pravidlá mimo rozsahu DHCP.
  insert into public.equipment_addresses (equipment_id, company_id, ip, mac)
  select e.id, _company, case when n = 1 then '192.168.1.10' else '' end, '00:1A:2B:3C:4D:' || lpad(to_hex(16 + n), 2, '0')
  from (select id, row_number() over (order by kind, name) n from public.equipment
        where company_id = _company and kind in ('audio', 'light') and deleted_at is null) e
  where n <= 4
  on conflict (equipment_id) do update set mac = case when public.equipment_addresses.mac = '' then excluded.mac else public.equipment_addresses.mac end;
  update public.wifi_networks set ip_rules = jsonb_build_array(
    jsonb_build_object('label', 'Zvukové pulty', 'kind', 'audio', 'match', 'pult|console|mix', 'from', 10, 'to', 19),
    jsonb_build_object('label', 'Bezdrôtové systémy', 'kind', 'audio', 'match', 'rx|prijímač|iem', 'from', 50, 'to', 59),
    jsonb_build_object('label', 'Zvuk', 'kind', 'audio', 'match', '', 'from', 20, 'to', 49),
    jsonb_build_object('label', 'Svetlo', 'kind', 'light', 'match', '', 'from', 60, 'to', 89),
    jsonb_build_object('label', 'Ostatné', 'kind', 'any', 'match', '', 'from', 90, 'to', 99))
  where company_id = _company and ssid = 'DEMO-FOH';

  -- Case: krehký nič navrch, ťažký len na podlahu.
  select array_agg(id order by name) into _cases from (select id, name from public.cases where company_id = _company order by name limit 2) c;
  if _cases is not null then
    update public.cases set load_rules = array['no_stack'] where id = _cases[1];
    if array_length(_cases, 1) > 1 then
      update public.cases set load_rules = array['floor_only', 'no_rotate'] where id = _cases[2];
    end if;
  end if;

  if _event.id is null then
    return;
  end if;

  -- Poradie nakladania: prvý case k dverám (vykladá sa prvý), druhý ku kabíne.
  if _cases is not null then
    insert into public.event_loading_prefs (event_id, company_id, places)
    values (_event.id, _company, jsonb_build_object(_cases[1]::text, 'doors') || case when array_length(_cases, 1) > 1 then jsonb_build_object(_cases[2]::text, 'cab') else '{}'::jsonb end)
    on conflict (event_id) do nothing;
  end if;

  -- Zostava pultu X32 so stageboxom SB1 na AES50 A a výstupmi z output listu.
  insert into public.event_console_setups (event_id, company_id, setup)
  values (_event.id, _company, jsonb_build_object(
    'model', 'x32', 'aes50a', jsonb_build_object('type', 'sd16', 'name', 'SB1'), 'aes50b', jsonb_build_object('type', 'none', 'name', ''), 'ultranet', false,
    'outs', coalesce((select jsonb_object_agg(o.id::text, case when o.kind = 'pa' then 'L:1' when o.kind = 'rec' then 'L:3' else 'A:' || o.number end)
                      from public.event_outputs o where o.company_id = _company and o.event_id = _event.id and o.number <= 4), '{}'::jsonb)))
  on conflict (event_id) do nothing;

  -- Elektrika: svetlá akcie na strechu (Socapex) a réžia na antoníku.
  select coalesce(jsonb_agg(jsonb_build_object('equipmentId', ee.equipment_id, 'quantity', ee.quantity)), '[]'::jsonb) into _lights
  from public.event_equipment ee join public.equipment e on e.id = ee.equipment_id
  where ee.company_id = _company and ee.event_id = _event.id and e.kind = 'light';
  insert into public.event_power_plans (company_id, event_id, plan)
  values (_company, _event.id, jsonb_build_object(
    'zones', jsonb_build_array(
      jsonb_build_object('id', 'z1', 'name', 'Strecha', 'kind', 'light', 'items', _lights, 'extraKw', 0, 'distro', 'socapex', 'distroName', 'Rozvádzač strecha'),
      jsonb_build_object('id', 'z2', 'name', 'Réžia (FOH)', 'kind', 'other', 'items', '[]'::jsonb, 'extraKw', 2.5, 'distro', 'antonik', 'distroName', 'Antoník FOH', 'distroFeed', 16, 'distroOutlets', 6)),
    'generators', '[]'::jsonb))
  on conflict (event_id) do nothing;

  -- Vec, ktorá na minulej akcii nešla a čaká na kontrolu na sklade.
  select e.id into _past from public.events e
  where e.company_id = _company and e.kind = 'event' and e.ends_on < current_date and e.status <> 'cancelled' order by e.ends_on desc limit 1;
  if _past.id is not null and _light.id is not null then
    insert into public.service_requests (company_id, equipment_id, event_id, title, description, priority)
    select _company, _light.id, _past.id, left('Nešlo na akcii: ' || e.name, 160), 'Po hodine zhaslo, po reštarte išlo.', 'normal'
    from public.equipment e where e.id = _light.id;
  end if;
end;
$$;
revoke execute on function public.seed_demo_v13(uuid) from public, anon, authenticated;

create or replace function public.create_demo_company()
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  _id uuid;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;
  select id into _id from public.companies where demo_owner = auth.uid();
  if _id is not null then
    return _id;
  end if;
  insert into public.companies (name, created_by, demo_owner) values ('DEMO – Ukážková firma', auth.uid(), auth.uid()) returning id into _id;
  insert into public.company_members (company_id, user_id, role) values (_id, auth.uid(), 'admin');
  perform public.seed_demo_company(_id);
  perform public.seed_demo_extras(_id, auth.uid());
  perform public.seed_demo_v4(_id, auth.uid());
  perform public.seed_demo_v46(_id);
  perform public.seed_demo_v7(_id);
  perform public.seed_demo_v11(_id);
  perform public.seed_demo_v12(_id);
  perform public.seed_demo_v13(_id);
  return _id;
end;
$$;

-- Existujúce demo firmy doplniť.
do $$
declare
  c record;
begin
  for c in select id from public.companies where demo_owner is not null loop
    begin
      perform public.seed_demo_v13(c.id);
    exception when others then
      raise notice 'Demo % sa nepodarilo doplniť: %', c.id, sqlerrm;
    end;
  end loop;
end;
$$;
