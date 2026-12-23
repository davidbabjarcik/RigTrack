-- RigTrack 14.8: bezpečnosť – prístup len k tomu, čo človeku patrí, a len kým je vo firme.
-- 1) Kópiu vlastnej techniky (shared_from) smie založiť len jej majiteľ – databáza to teraz overuje sama.
-- 2) Kópia sa riadi pôvodnou položkou, len kým obe patria tomu istému človeku a ten je členom oboch firiem.
-- 3) Kartu s kontom človeka smie správca založiť len pre člena svojej firmy.
-- 4) Po odchode z firmy už človek svoju kartu v nej nečíta ani nemení a jeho profil sa tam neprenáša.
-- 5) Neprihlásený návštevník nemá nič na štyroch tabuľkách, kde mu oprávnenie ostalo.

-- 1) a 2) Zdieľaná vlastná technika -----------------------------------------------------------------------------

/** Patrí položka prihlásenému (vlastník je jeho karta) a je stále členom tej firmy? */
create or replace function public.owns_equipment(_equipment_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.equipment e
    join public.staff s on s.id = e.owner_staff_id and s.company_id = e.company_id
    where e.id = _equipment_id and s.member_id = auth.uid() and public.is_company_member(e.company_id)
  )
$$;

create or replace function public.equipment_check_shared_from()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  -- Bez prihláseného používateľa ide o obnovu zálohy správcom databázy.
  if auth.uid() is not null and not public.owns_equipment(new.shared_from) then
    raise exception 'Táto technika vám nepatrí' using errcode = 'insufficient_privilege';
  end if;
  return new;
end;
$$;
revoke execute on function public.equipment_check_shared_from() from public, anon, authenticated;
drop trigger if exists equipment_check_shared_from on public.equipment;
create trigger equipment_check_shared_from before insert or update of shared_from on public.equipment
  for each row when (new.shared_from is not null) execute function public.equipment_check_shared_from();

/** Platná kópia: kópiu aj pôvodnú položku má ten istý človek a je členom oboch firiem. */
create or replace function public.is_live_copy(_copy_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.equipment c
    join public.equipment o on o.id = c.shared_from
    join public.staff cs on cs.id = c.owner_staff_id and cs.company_id = c.company_id
    join public.staff os on os.id = o.owner_staff_id and os.company_id = o.company_id and os.member_id = cs.member_id
    join public.company_members cm on cm.company_id = c.company_id and cm.user_id = cs.member_id
    join public.company_members om on om.company_id = o.company_id and om.user_id = os.member_id
    where c.id = _copy_id
  )
$$;
revoke execute on function public.is_live_copy(uuid) from public, anon, authenticated;

create or replace function public.equipment_sync_copies()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.shared_from is not null then return new; end if;
  update public.equipment c
    set name = new.name, kind = new.kind, attributes = new.attributes, manufacturer = new.manufacturer, model = new.model,
        serial_number = new.serial_number, quantity = new.quantity, track_units = new.track_units, unit_ids = new.unit_ids, note = new.note
    where c.shared_from = new.id and public.is_live_copy(c.id)
      and (c.name, c.kind, c.attributes, c.manufacturer, c.model, c.serial_number, c.quantity, c.track_units, c.unit_ids, c.note)
          is distinct from (new.name, new.kind, new.attributes, new.manufacturer, new.model, new.serial_number, new.quantity, new.track_units, new.unit_ids, new.note);
  return new;
end;
$$;

create or replace function public.sync_own_equipment(_equipment_id uuid)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  e public.equipment%rowtype;
  _count integer;
begin
  if not public.owns_equipment(_equipment_id) then
    raise exception 'Táto technika vám nepatrí' using errcode = 'insufficient_privilege';
  end if;
  select * into e from public.equipment where id = _equipment_id;
  update public.equipment c
    set name = e.name, kind = e.kind, attributes = e.attributes, manufacturer = e.manufacturer, model = e.model,
        serial_number = e.serial_number, quantity = e.quantity, track_units = e.track_units, unit_ids = e.unit_ids, note = e.note
    where c.shared_from = _equipment_id and public.is_live_copy(c.id);
  get diagnostics _count = row_count;
  return _count;
end;
$$;

create or replace function public.gear_busy_elsewhere(_company_id uuid, _from date, _to date)
returns table (equipment_id uuid, quantity integer, starts_on date, ends_on date)
language sql stable security definer set search_path = '' as $$
  select x.id, sum(ee.quantity)::integer, min(e.starts_on), max(e.ends_on)
  from public.equipment x
  join public.equipment r on coalesce(r.shared_from, r.id) = coalesce(x.shared_from, x.id) and r.company_id <> x.company_id
  join public.event_equipment ee on ee.equipment_id = r.id
  join public.events e on e.id = ee.event_id
  join public.companies co on co.id = e.company_id
  where public.can(_company_id, 'events.view')
    and x.company_id = _company_id
    and co.demo_owner is null
    and (x.shared_from is not null or exists (select 1 from public.equipment c where c.shared_from = x.id))
    and (x.shared_from is null or public.is_live_copy(x.id))
    and (r.shared_from is null or public.is_live_copy(r.id))
    and e.status <> 'cancelled'
    and e.starts_on <= _to and e.ends_on >= _from
  group by x.id;
$$;

-- 3) a 4) Karta zamestnanca -------------------------------------------------------------------------------------

drop policy if exists staff_insert on public.staff;
create policy staff_insert on public.staff for insert to authenticated with check (
  (public.can(company_id, 'staff.manage') and (member_id is null or public.is_member_of(company_id, member_id)))
  or (member_id = (select auth.uid()) and public.is_company_member(company_id))
);
drop policy if exists staff_select on public.staff;
create policy staff_select on public.staff for select to authenticated using (
  public.can(company_id, 'staff.view') or (member_id = (select auth.uid()) and public.is_company_member(company_id))
);
drop policy if exists staff_update on public.staff;
create policy staff_update on public.staff for update to authenticated
  using (public.can(company_id, 'staff.manage') or (member_id = (select auth.uid()) and public.is_company_member(company_id)))
  with check (public.can(company_id, 'staff.manage') or (member_id = (select auth.uid()) and public.is_company_member(company_id)));

create or replace function public.is_my_staff(_staff_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff s where s.id = _staff_id and s.member_id = auth.uid() and public.is_company_member(s.company_id))
$$;

create or replace function public.fill_staff_from_profile()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  p public.personal_profiles%rowtype;
begin
  if new.member_id is null or not new.sync_profile or not public.is_member_of(new.company_id, new.member_id) then return new; end if;
  if tg_op = 'UPDATE' and old.sync_profile then return new; end if;
  select * into p from public.personal_profiles where user_id = new.member_id;
  if found then
    new.phone := p.phone;
    new.email := p.email;
    new.birth_date := p.birth_date;
    new.name_day := p.name_day;
    new.licences := p.licences;
    if p.socials <> '{}'::jsonb then new.socials := p.socials; end if;
    if p.skills <> '' then new.skills := p.skills; end if;
  end if;
  return new;
end;
$$;

create or replace function public.apply_personal_profile(_user_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  p public.personal_profiles%rowtype;
begin
  select * into p from public.personal_profiles where user_id = _user_id;
  if not found then return; end if;
  update public.staff s
    set phone = p.phone, email = p.email, birth_date = p.birth_date, name_day = p.name_day, licences = p.licences,
        socials = case when p.socials = '{}'::jsonb then s.socials else p.socials end,
        skills = case when p.skills = '' then s.skills else p.skills end
    where s.member_id = _user_id and s.sync_profile and public.is_member_of(s.company_id, _user_id);
  if p.home_address <> '' then
    insert into public.member_homes (company_id, user_id, address, lat, lon, updated_at)
      select m.company_id, _user_id, p.home_address, p.home_lat, p.home_lon, now()
      from public.company_members m where m.user_id = _user_id
    on conflict (company_id, user_id) do update set address = excluded.address, lat = excluded.lat, lon = excluded.lon, updated_at = now();
  end if;
end;
$$;

create or replace function public.sync_profile_name()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if pg_trigger_depth() > 1 then
    return new;
  end if;
  if tg_table_name = 'profiles' then
    update public.staff set name = new.full_name
    where member_id = new.id and name is distinct from new.full_name and public.is_member_of(company_id, new.id);
  elsif new.member_id is not null and new.member_id = auth.uid() and trim(new.name) <> '' then
    update public.profiles set full_name = new.name where id = new.member_id and full_name is distinct from new.name;
  end if;
  return new;
end;
$$;

-- Vlastná fotka na karte: nahrať a zmazať ju smie len ten, kto je vo firme.
drop policy if exists equipment_photos_own_staff_insert on storage.objects;
create policy equipment_photos_own_staff_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'equipment-photos'
    and exists (
      select 1 from public.staff s
      where s.company_id::text = (storage.foldername(objects.name))[1]
        and s.member_id = auth.uid()
        and public.is_company_member(s.company_id)
        and storage.filename(objects.name) like 'staff-' || s.id::text || '-%'
    )
  );
drop policy if exists equipment_photos_own_staff_delete on storage.objects;
create policy equipment_photos_own_staff_delete on storage.objects for delete to authenticated
  using (
    bucket_id = 'equipment-photos'
    and exists (
      select 1 from public.staff s
      where s.company_id::text = (storage.foldername(objects.name))[1]
        and s.member_id = auth.uid()
        and public.is_company_member(s.company_id)
        and storage.filename(objects.name) like 'staff-' || s.id::text || '-%'
    )
  );

-- 5) Neprihlásený návštevník --------------------------------------------------------------------------------------

revoke all on public.equipment_requests, public.event_contracts, public.maintenance_records, public.maintenance_rules from anon;
