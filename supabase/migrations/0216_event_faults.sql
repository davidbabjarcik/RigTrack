-- 0216: Čo nešlo na akcii. Po akcii ktokoľvek z firmy označí vec (aj konkrétny kus), ktorá nefungovala, ako mala –
-- zapíše sa ako žiadosť o servis s odkazom na akciu. Na sklade ju potom skontroluje ten, kto smie upravovať techniku
-- (alebo servis): „v poriadku“ ju uzavrie, „do servisu“ ju odovzdá servisu. Zmenu stavu robí len funkcia nižšie,
-- priamy zápis do žiadosti ostáva len so servisným oprávnením ako doteraz.

alter table public.service_requests add column if not exists event_id uuid references public.events (id) on delete set null;
create index if not exists service_requests_event_idx on public.service_requests (event_id) where event_id is not null;
grant insert (event_id) on public.service_requests to authenticated;

alter policy service_requests_insert on public.service_requests
  with check (
    public.is_company_member(company_id)
    and (equipment_id is null or exists (select 1 from public.equipment e where e.id = equipment_id and e.company_id = service_requests.company_id))
    and (vehicle_id is null or exists (select 1 from public.vehicles v where v.id = vehicle_id and v.company_id = service_requests.company_id))
    and (event_id is null or exists (select 1 from public.events ev where ev.id = event_id and ev.company_id = service_requests.company_id))
  );

-- Veci z akcií na kontrolu vidí aj sklad (úprava techniky), nielen servis a ten, kto ich nahlásil.
alter policy service_requests_select on public.service_requests
  using (
    public.can(company_id, 'service.view')
    or (requested_by = (select auth.uid()) and public.is_company_member(company_id))
    or (event_id is not null and public.can(company_id, 'equipment.edit'))
  );

-- Kontrola na sklade: _ok = funguje (uzavrie sa), inak ide do servisu. Kto a čo zistil, sa zapíše do odpovede.
create or replace function public.resolve_event_fault(_request_id uuid, _ok boolean, _note text default '')
returns void language plpgsql security definer set search_path = '' as $$
declare
  r record;
  who text;
  note text := left(trim(coalesce(_note, '')), 800);
begin
  select company_id, event_id, status into r from public.service_requests where id = _request_id;
  if r.company_id is null or r.event_id is null
     or not (public.can(r.company_id, 'equipment.edit') or public.can(r.company_id, 'service.edit')) then
    raise exception 'Záznam neexistuje alebo nemáte oprávnenie' using errcode = 'insufficient_privilege';
  end if;
  if r.status <> 'open' then
    raise exception 'Táto vec už je skontrolovaná' using errcode = 'check_violation';
  end if;
  select coalesce(nullif(trim(p.full_name), ''), p.email, '') into who from public.profiles p where p.id = auth.uid();
  update public.service_requests
     set status = case when _ok then 'done' else 'in_progress' end,
         response = left(
           (case when _ok then 'Skontrolované na sklade – funguje' else 'Na sklade potvrdená porucha – do servisu' end)
           || case when coalesce(who, '') <> '' then ' (' || who || ')' else '' end
           || case when note <> '' then ': ' || note else '.' end, 1000)
   where id = _request_id;
end;
$$;
revoke execute on function public.resolve_event_fault(uuid, boolean, text) from public, anon;
grant execute on function public.resolve_event_fault(uuid, boolean, text) to authenticated;
