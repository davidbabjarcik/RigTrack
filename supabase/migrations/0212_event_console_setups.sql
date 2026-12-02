-- 0212: Zostava pultu X32 / M32 k eventu: model, stageboxy na AES50 A/B, osobné mixy P16 a zásuvky výstupov.
-- Z nej a z input / output listu aplikácia vypočíta routing do scény. Čítajú členovia s events.view,
-- menia členovia s events.edit; kto a kedy zapíše server.

create table if not exists public.event_console_setups (
  event_id uuid primary key,
  company_id uuid not null,
  setup jsonb not null default '{}'::jsonb check (
    jsonb_typeof(setup) = 'object'
    and pg_column_size(setup) <= 20000
    and coalesce(setup ->> 'model', 'x32') in ('x32', 'x32compact', 'x32producer', 'x32rack', 'x32core', 'm32', 'm32r', 'm32c')
    and (setup -> 'outs' is null or jsonb_typeof(setup -> 'outs') = 'object')
  ),
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid() references public.profiles (id) on delete set null,
  unique (company_id, event_id),
  foreign key (company_id, event_id) references public.events (company_id, id) on delete cascade
);
create index if not exists event_console_setups_updated_by_idx on public.event_console_setups (updated_by);
alter table public.event_console_setups enable row level security;

drop policy if exists event_console_setups_select on public.event_console_setups;
create policy event_console_setups_select on public.event_console_setups for select to authenticated
  using (public.can(company_id, 'events.view'));
drop policy if exists event_console_setups_insert on public.event_console_setups;
create policy event_console_setups_insert on public.event_console_setups for insert to authenticated
  with check (public.can(company_id, 'events.edit'));
drop policy if exists event_console_setups_update on public.event_console_setups;
create policy event_console_setups_update on public.event_console_setups for update to authenticated
  using (public.can(company_id, 'events.edit')) with check (public.can(company_id, 'events.edit'));
drop policy if exists mfa_required on public.event_console_setups;
create policy mfa_required on public.event_console_setups as restrictive for all to authenticated
  using ((select public.mfa_ok())) with check ((select public.mfa_ok()));

revoke all on public.event_console_setups from anon, authenticated;
grant select on public.event_console_setups to authenticated;
grant insert (event_id, company_id, setup) on public.event_console_setups to authenticated;
grant update (setup) on public.event_console_setups to authenticated;

create or replace function public.event_console_setups_stamp()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  if tg_op = 'UPDATE' then
    new.event_id := old.event_id;
    new.company_id := old.company_id;
  end if;
  return new;
end;
$$;
revoke execute on function public.event_console_setups_stamp() from public, anon, authenticated;

drop trigger if exists event_console_setups_stamp on public.event_console_setups;
create trigger event_console_setups_stamp before insert or update on public.event_console_setups
  for each row execute function public.event_console_setups_stamp();
