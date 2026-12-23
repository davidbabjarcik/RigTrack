-- RigTrack 14.6: mikrofón / DI zapísaný textom v input liste, keď nie je v technike firmy (tabuľka a vkladanie z Excelu).

alter table public.event_patch add column if not exists mic_text text not null default '' check (char_length(mic_text) <= 80);
grant update (mic_text) on public.event_patch to authenticated;

-- Kópia podkladov medzi akciami prenáša aj tento stĺpec (inak nezmenené oproti 0203).
create or replace function public.copy_show_docs(_from_event uuid, _to_event uuid, _what text[])
returns integer language plpgsql security definer set search_path = '' as $$
declare
  _company uuid;
  _target uuid;
  _shift integer;
  _count integer := 0;
begin
  select company_id into _company from public.events where id = _from_event;
  select company_id into _target from public.events where id = _to_event;
  if _company is null or _target is distinct from _company or _from_event = _to_event
     or not public.can(_company, 'events.view') or not public.can(_company, 'events.edit') then
    raise exception 'Akcia neexistuje alebo nemáte oprávnenie' using errcode = 'insufficient_privilege';
  end if;
  if 'iolist' = any(_what) then
    delete from public.event_patch where company_id = _company and event_id = _to_event;
    insert into public.event_patch (company_id, event_id, channel, name, stagebox, stagebox_input, source, equipment_id, capsule_id, connector, stand, phantom, note, insert_note, color, mic_text)
    select company_id, _to_event, channel, name, stagebox, stagebox_input, source, equipment_id, capsule_id, connector, stand, phantom, note, insert_note, color, mic_text
    from public.event_patch where company_id = _company and event_id = _from_event;
    delete from public.event_outputs where company_id = _company and event_id = _to_event;
    insert into public.event_outputs (company_id, event_id, number, name, kind, mix, destination, equipment_id, stereo, note)
    select company_id, _to_event, number, name, kind, mix, destination, equipment_id, stereo, note
    from public.event_outputs where company_id = _company and event_id = _from_event;
    _count := _count + 1;
  end if;
  if 'stageplot' = any(_what) and exists (select 1 from public.stage_plots where event_id = _from_event) then
    insert into public.stage_plots (event_id, company_id, width_m, depth_m, items, note, version, updated_at, updated_by)
    select _to_event, company_id, width_m, depth_m, items, note, 0, now(), auth.uid() from public.stage_plots where event_id = _from_event
    on conflict (event_id) do update set width_m = excluded.width_m, depth_m = excluded.depth_m, items = excluded.items, note = excluded.note, version = public.stage_plots.version + 1, updated_at = now(), updated_by = auth.uid();
    _count := _count + 1;
  end if;
  if 'synoptic' = any(_what) and exists (select 1 from public.event_synoptics where event_id = _from_event) then
    insert into public.event_synoptics (event_id, company_id, nodes, links, note, version, updated_at, updated_by)
    select _to_event, company_id, nodes, links, note, 0, now(), auth.uid() from public.event_synoptics where event_id = _from_event
    on conflict (event_id) do update set nodes = excluded.nodes, links = excluded.links, note = excluded.note, version = public.event_synoptics.version + 1, updated_at = now(), updated_by = auth.uid();
    _count := _count + 1;
  end if;
  if 'rfplan' = any(_what) and exists (select 1 from public.event_rf_plans where event_id = _from_event) then
    insert into public.event_rf_plans (event_id, company_id, channels, settings, excluded_tv, place, note, version, updated_at, updated_by)
    select _to_event, company_id,
      coalesce((select jsonb_agg(c || jsonb_build_object('freq_mhz', null, 'locked', false)) from jsonb_array_elements(channels) c), '[]'::jsonb),
      settings, '[]'::jsonb, '', note, 0, now(), auth.uid()
    from public.event_rf_plans where event_id = _from_event
    on conflict (event_id) do update set channels = excluded.channels, settings = excluded.settings, excluded_tv = excluded.excluded_tv, place = excluded.place,
      note = excluded.note, version = public.event_rf_plans.version + 1, updated_at = now(), updated_by = auth.uid();
    _count := _count + 1;
  end if;
  if 'schedule' = any(_what) then
    select (t.starts_on - f.starts_on) into _shift from public.events f, public.events t where f.id = _from_event and t.id = _to_event;
    delete from public.event_schedule_items where company_id = _company and event_id = _to_event;
    insert into public.event_schedule_items (company_id, event_id, day, starts_at, ends_at, stage, kind, title, note)
    select company_id, _to_event, day + _shift, starts_at, ends_at, stage, kind, title, note
    from public.event_schedule_items where company_id = _company and event_id = _from_event;
    _count := _count + 1;
  end if;
  return _count;
end;
$$;
revoke execute on function public.copy_show_docs(uuid, uuid, text[]) from public, anon;
grant execute on function public.copy_show_docs(uuid, uuid, text[]) to authenticated;
