-- RigTrack 14.13: prehľad dostupnosti po dňoch.
-- Rovnaké pravidlá ako gear_busy_elsewhere, ale po jednotlivých termínoch (bez názvov eventov), aby sa obsadenie
-- vlastnej techniky na eventoch inej firmy dalo rozložiť na dni.

create or replace function public.gear_busy_elsewhere_periods(_company_id uuid, _from date, _to date)
returns table (equipment_id uuid, quantity integer, starts_on date, ends_on date)
language sql stable security definer set search_path = '' as $$
  select x.id, sum(ee.quantity)::integer, e.starts_on, e.ends_on
  from public.equipment x
  join public.equipment r on coalesce(r.shared_from, r.id) = coalesce(x.shared_from, x.id) and r.company_id <> x.company_id
  join public.event_equipment ee on ee.equipment_id = r.id
  join public.events e on e.id = ee.event_id
  join public.companies co on co.id = e.company_id
  where public.can(_company_id, 'events.view')
    and x.company_id = _company_id
    and _to - _from <= 366
    and co.demo_owner is null
    and (x.shared_from is not null or exists (select 1 from public.equipment c where c.shared_from = x.id))
    and (x.shared_from is null or public.is_live_copy(x.id))
    and (r.shared_from is null or public.is_live_copy(r.id))
    and e.status <> 'cancelled'
    and e.starts_on <= _to and e.ends_on >= _from
  group by x.id, e.starts_on, e.ends_on;
$$;
revoke execute on function public.gear_busy_elsewhere_periods(uuid, date, date) from public, anon;
grant execute on function public.gear_busy_elsewhere_periods(uuid, date, date) to authenticated;

notify pgrst, 'reload schema';
