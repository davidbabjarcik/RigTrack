-- 0211: Nakladanie eventu – voľby pre celý tím namiesto prehliadača: čo ide k dverám (vykladá sa prvé),
-- čo ku kabíne (vykladá sa posledné), ktorý kus do ktorého vozidla a s ktorými vozidlami nepočítať.
-- Kľúč kusu je id case alebo „eq:<id techniky>“. Hodnoty čistí trigger; čítajú členovia s events.view,
-- menia členovia s events.edit.

create table if not exists public.event_loading_prefs (
  event_id uuid primary key,
  company_id uuid not null,
  places jsonb not null default '{}'::jsonb check (jsonb_typeof(places) = 'object' and pg_column_size(places) <= 30000),
  vehicles jsonb not null default '{}'::jsonb check (jsonb_typeof(vehicles) = 'object' and pg_column_size(vehicles) <= 40000),
  excluded jsonb not null default '[]'::jsonb check (jsonb_typeof(excluded) = 'array' and pg_column_size(excluded) <= 4000),
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid() references public.profiles (id) on delete set null,
  unique (company_id, event_id),
  foreign key (company_id, event_id) references public.events (company_id, id) on delete cascade
);
create index if not exists event_loading_prefs_updated_by_idx on public.event_loading_prefs (updated_by);
alter table public.event_loading_prefs enable row level security;

drop policy if exists event_loading_prefs_select on public.event_loading_prefs;
create policy event_loading_prefs_select on public.event_loading_prefs for select to authenticated
  using (public.can(company_id, 'events.view'));
drop policy if exists event_loading_prefs_insert on public.event_loading_prefs;
create policy event_loading_prefs_insert on public.event_loading_prefs for insert to authenticated
  with check (public.can(company_id, 'events.edit'));
drop policy if exists event_loading_prefs_update on public.event_loading_prefs;
create policy event_loading_prefs_update on public.event_loading_prefs for update to authenticated
  using (public.can(company_id, 'events.edit')) with check (public.can(company_id, 'events.edit'));
drop policy if exists mfa_required on public.event_loading_prefs;
create policy mfa_required on public.event_loading_prefs as restrictive for all to authenticated
  using ((select public.mfa_ok())) with check ((select public.mfa_ok()));

revoke all on public.event_loading_prefs from anon, authenticated;
grant select on public.event_loading_prefs to authenticated;
grant insert (event_id, company_id, places, vehicles, excluded) on public.event_loading_prefs to authenticated;
grant update (places, vehicles, excluded) on public.event_loading_prefs to authenticated;

-- Kľúč kusu: uuid case alebo „eq:“ + uuid techniky.
create or replace function public.loading_item_key_ok(_key text)
returns boolean language sql immutable set search_path = '' as $$
  select _key ~ '^(eq:)?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
$$;

-- Vyčistí voľby: len platné kľúče, miesta cab/doors, vozidlá tej istej firmy; kto a kedy zapíše server.
create or replace function public.event_loading_prefs_clean()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.places := coalesce((
    select jsonb_object_agg(key, value) from (
      select key, value from jsonb_each(new.places)
      where public.loading_item_key_ok(key) and value in ('"cab"'::jsonb, '"doors"'::jsonb)
      limit 500
    ) s
  ), '{}'::jsonb);
  new.vehicles := coalesce((
    select jsonb_object_agg(key, value) from (
      select e.key, e.value from jsonb_each(new.vehicles) e
      join public.vehicles v on v.company_id = new.company_id and v.id::text = (e.value #>> '{}')
      where public.loading_item_key_ok(e.key) and jsonb_typeof(e.value) = 'string'
      limit 500
    ) s
  ), '{}'::jsonb);
  new.excluded := coalesce((
    select jsonb_agg(to_jsonb(v.id)) from public.vehicles v
    where v.company_id = new.company_id
      and v.id::text in (select x #>> '{}' from jsonb_array_elements(new.excluded) x where jsonb_typeof(x) = 'string')
  ), '[]'::jsonb);
  new.updated_at := now();
  new.updated_by := auth.uid();
  if tg_op = 'UPDATE' then
    new.event_id := old.event_id;
    new.company_id := old.company_id;
  end if;
  return new;
end;
$$;
revoke execute on function public.event_loading_prefs_clean() from public, anon, authenticated;
revoke execute on function public.loading_item_key_ok(text) from public, anon;
grant execute on function public.loading_item_key_ok(text) to authenticated;

drop trigger if exists event_loading_prefs_clean on public.event_loading_prefs;
create trigger event_loading_prefs_clean before insert or update on public.event_loading_prefs
  for each row execute function public.event_loading_prefs_clean();
