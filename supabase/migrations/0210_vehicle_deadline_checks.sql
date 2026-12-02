-- 0210: Overenie termínov vozidla (STK, emisná kontrola, PZP, diaľničná známka) na oficiálnych stránkach.
-- Overuje človek (stránky majú CAPTCHA, API nie je); appka si zapamätá, kto, kedy a aký dátum potvrdil.
-- Zapisuje sa len cez verify_vehicle_deadline – kto a kedy doplní server, klient to podvrhnúť nevie.

alter table public.vehicles add column if not exists deadline_checks jsonb not null default '{}'::jsonb;

do $$
begin
  alter table public.vehicles drop constraint if exists vehicles_deadline_checks_check;
  alter table public.vehicles add constraint vehicles_deadline_checks_check
    check (jsonb_typeof(deadline_checks) = 'object' and pg_column_size(deadline_checks) <= 4000);
end;
$$;

grant select (deadline_checks) on public.vehicles to authenticated;
-- Obnova zo zálohy vkladá celé riadky; overenia z nej sa však nepreberú (trigger nižšie ich vynuluje).
grant insert (deadline_checks) on public.vehicles to authenticated;

create or replace function public.vehicles_reset_deadline_checks()
returns trigger language plpgsql set search_path = '' as $$
begin
  if coalesce(current_setting('rigtrack.vehicle_check', true), '') <> 'on' then
    if tg_op = 'INSERT' then
      new.deadline_checks := '{}'::jsonb;
    else
      new.deadline_checks := old.deadline_checks;
    end if;
  end if;
  return new;
end;
$$;
revoke execute on function public.vehicles_reset_deadline_checks() from public, anon, authenticated;

drop trigger if exists vehicles_deadline_checks_guard on public.vehicles;
create trigger vehicles_deadline_checks_guard before insert or update of deadline_checks on public.vehicles
  for each row execute function public.vehicles_reset_deadline_checks();

-- Potvrdí termín po overení: uloží dátum platnosti a kto / kedy overil.
create or replace function public.verify_vehicle_deadline(_vehicle_id uuid, _key text, _until date)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  _company uuid;
  _check jsonb;
begin
  if _key not in ('stk', 'ek', 'pzp', 'vignette') then
    raise exception 'Neznámy termín' using errcode = 'check_violation';
  end if;
  if _until is null or _until < date '2000-01-01' or _until > current_date + interval '20 years' then
    raise exception 'Zadajte platný dátum' using errcode = 'check_violation';
  end if;
  select company_id into _company from public.vehicles where id = _vehicle_id;
  if _company is null or not public.can(_company, 'vehicles.edit') then
    raise exception 'Vozidlo neexistuje alebo nemáte oprávnenie' using errcode = 'insufficient_privilege';
  end if;
  _check := jsonb_build_object(
    'until', _until,
    'on', current_date,
    'by', auth.uid(),
    'byName', coalesce((select coalesce(nullif(btrim(p.full_name), ''), p.email) from public.profiles p where p.id = auth.uid()), '')
  );
  perform set_config('rigtrack.vehicle_check', 'on', true);
  update public.vehicles set
    stk_until = case when _key = 'stk' then _until else stk_until end,
    ek_until = case when _key = 'ek' then _until else ek_until end,
    pzp_until = case when _key = 'pzp' then _until else pzp_until end,
    vignette_until = case when _key = 'vignette' then _until else vignette_until end,
    deadline_checks = deadline_checks || jsonb_build_object(_key, _check)
  where id = _vehicle_id and company_id = _company;
  perform set_config('rigtrack.vehicle_check', '', true);
  return _check;
end;
$$;
revoke execute on function public.verify_vehicle_deadline(uuid, text, date) from public, anon;
grant execute on function public.verify_vehicle_deadline(uuid, text, date) to authenticated;
