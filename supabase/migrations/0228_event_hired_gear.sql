-- RigTrack 14.14: technika požičaná od inej firmy priamo v evente.
-- Vedie sa zvlášť popri vlastnej technike, takže do obsadenosti vlastných kusov nevstupuje. V pack liste sa
-- odškrtáva pri nakladaní (out_at) aj pri návrate z akcie (back_at); returned_at = vrátené dodávateľovi.
-- Cena sa sem neukladá – ide do nákladov eventu.

create table if not exists public.event_hired_gear (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  event_id uuid not null,
  partner_id uuid,
  supplier text not null check (char_length(trim(supplier)) between 1 and 120),
  name text not null check (char_length(trim(name)) between 1 and 120),
  quantity integer not null check (quantity between 1 and 10000),
  note text not null default '' check (char_length(note) <= 200),
  out_at timestamptz,
  out_by_name text not null default '',
  back_at timestamptz,
  back_by_name text not null default '',
  returned_at timestamptz,
  returned_by_name text not null default '',
  created_at timestamptz not null default now(),
  foreign key (company_id, event_id) references public.events (company_id, id) on delete cascade,
  foreign key (company_id, partner_id) references public.partners (company_id, id) on delete set null (partner_id)
);
create index if not exists event_hired_gear_event_idx on public.event_hired_gear (company_id, event_id);
create index if not exists event_hired_gear_partner_idx on public.event_hired_gear (company_id, partner_id);

-- Kto a kedy odškrtol, určuje server, nie mobil.
create or replace function public.stamp_hired_gear()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  _who text := coalesce((select coalesce(nullif(trim(p.full_name), ''), p.email) from public.profiles p where p.id = auth.uid()), '');
begin
  if new.out_at is null then
    new.out_by_name := '';
  elsif old.out_at is null then
    new.out_at := now();
    new.out_by_name := _who;
  else
    new.out_at := old.out_at;
  end if;
  if new.back_at is null then
    new.back_by_name := '';
  elsif old.back_at is null then
    new.back_at := now();
    new.back_by_name := _who;
  else
    new.back_at := old.back_at;
  end if;
  if new.returned_at is null then
    new.returned_by_name := '';
  elsif old.returned_at is null then
    new.returned_at := now();
    new.returned_by_name := _who;
  else
    new.returned_at := old.returned_at;
  end if;
  return new;
end;
$$;
revoke execute on function public.stamp_hired_gear() from public, anon, authenticated;
drop trigger if exists event_hired_gear_stamp on public.event_hired_gear;
create trigger event_hired_gear_stamp before update on public.event_hired_gear
  for each row execute function public.stamp_hired_gear();

alter table public.event_hired_gear enable row level security;
drop policy if exists event_hired_gear_select on public.event_hired_gear;
drop policy if exists event_hired_gear_insert on public.event_hired_gear;
drop policy if exists event_hired_gear_update on public.event_hired_gear;
drop policy if exists event_hired_gear_delete on public.event_hired_gear;
create policy event_hired_gear_select on public.event_hired_gear for select to authenticated
  using (public.can(company_id, 'events.view'));
create policy event_hired_gear_insert on public.event_hired_gear for insert to authenticated
  with check (public.can(company_id, 'events.edit'));
-- Odškrtnúť smie, kto upravuje eventy, alebo posádka eventu (rovnako ako v pack liste).
create policy event_hired_gear_update on public.event_hired_gear for update to authenticated
  using (public.can(company_id, 'events.edit') or public.is_event_crew(event_id))
  with check (public.can(company_id, 'events.edit') or public.is_event_crew(event_id));
create policy event_hired_gear_delete on public.event_hired_gear for delete to authenticated
  using (public.can(company_id, 'events.edit'));
drop policy if exists mfa_required on public.event_hired_gear;
create policy mfa_required on public.event_hired_gear as restrictive for all to authenticated
  using ((select public.mfa_ok())) with check ((select public.mfa_ok()));

revoke all on public.event_hired_gear from anon, authenticated;
grant select, insert, delete on public.event_hired_gear to authenticated;
grant update (out_at, back_at, returned_at) on public.event_hired_gear to authenticated;

notify pgrst, 'reload schema';
