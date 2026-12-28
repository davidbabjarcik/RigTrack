-- RigTrack 14.15: vlastná technika človeka sa z firmy nedá zmazať úplne.
-- Vlastná technika aj vlastný case sú vedené vo firme (vlastník = karta človeka). Keď ich firma zmaže, prepíše na
-- iného vlastníka, zmaže kartu, odoberie človeka z firmy alebo sa zruší celá firma, vec zmizne len z tej firmy
-- a človeku ostane v Mojej technike. Odtiaľ ju môže dať do ktorejkoľvek svojej firmy alebo ju sám odstrániť.
-- Kým má vec v inej svojej firme, nič sa neukladá – v Mojej technike ju vidí odtiaľ.

create table if not exists public.personal_gear (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  item text not null check (item in ('equipment', 'case')),
  -- Záznam vo firme, z ktorého vec pochádza (kým je v koši, dá sa vrátiť ten istý).
  source_id uuid not null,
  company_name text not null default '',
  name text not null,
  quantity integer not null default 1,
  -- Vlastnosti samotnej veci (výrobca, model, sériové číslo, rozmery…), nie údaje firmy.
  data jsonb not null default '{}'::jsonb,
  kept_at timestamptz not null default now(),
  unique (user_id, item, source_id)
);

alter table public.personal_gear enable row level security;
drop policy if exists personal_gear_select on public.personal_gear;
drop policy if exists personal_gear_delete on public.personal_gear;
create policy personal_gear_select on public.personal_gear for select to authenticated using (user_id = (select auth.uid()));
create policy personal_gear_delete on public.personal_gear for delete to authenticated using (user_id = (select auth.uid()));
drop policy if exists mfa_required on public.personal_gear;
create policy mfa_required on public.personal_gear as restrictive for all to authenticated
  using ((select public.mfa_ok())) with check ((select public.mfa_ok()));
-- Zapisuje len databáza sama, keď vec z firmy zmizne; človek svoju vidí a môže ju odstrániť.
revoke all on public.personal_gear from anon, authenticated;
grant select, delete on public.personal_gear to authenticated;

/** Uloží človeku vec, ktorú práve stráca firma. Nikdy nezastaví zmazanie vo firme. */
create or replace function public.keep_own_gear(_item text, _row jsonb, _user uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  _id uuid := (_row ->> 'id')::uuid;
  _company uuid := (_row ->> 'company_id')::uuid;
  _origin uuid := coalesce((_row ->> 'shared_from')::uuid, (_row ->> 'id')::uuid);
  _company_name text;
  _fields text[] := case when _item = 'case'
    then array['kind', 'note', 'weight_kg', 'width_cm', 'length_cm', 'depth_cm', 'rack_units', 'corners_included', 'wheels', 'load_rules']
    else array['kind', 'manufacturer', 'model', 'serial_number', 'attributes', 'track_units', 'unit_ids', 'unit_info', 'links', 'purchased_on', 'note']
  end;
begin
  -- Účet, ktorý sa práve ruší, si nič neukladá.
  if _user is null or not exists (select 1 from public.profiles p where p.id = _user) then return; end if;
  -- Ukážková firma nie je skutočná; pri rušení celej firmy sa veci uložili ešte pred jej zmazaním.
  select c.name into _company_name from public.companies c where c.id = _company and c.demo_owner is null;
  if not found then return; end if;
  -- Tá istá vec je aj v inej jeho firme.
  if _item = 'equipment' and exists (
    select 1
    from public.equipment e
    join public.staff s on s.id = e.owner_staff_id and s.company_id = e.company_id
    join public.company_members m on m.company_id = e.company_id and m.user_id = s.member_id
    where (e.id = _origin or e.shared_from = _origin) and e.company_id <> _company and e.deleted_at is null and s.member_id = _user
  ) then return; end if;
  if (select count(*) from public.personal_gear g where g.user_id = _user) >= 5000 then return; end if;

  insert into public.personal_gear (user_id, item, source_id, company_name, name, quantity, data)
  values (
    _user, _item, _id, _company_name, _row ->> 'name', coalesce((_row ->> 'quantity')::integer, 1),
    (select coalesce(jsonb_object_agg(f.key, f.value), '{}'::jsonb) from jsonb_each(_row) f where f.key = any (_fields) and f.value <> 'null'::jsonb)
  )
  on conflict (user_id, item, source_id) do update
    set company_name = excluded.company_name, name = excluded.name, quantity = excluded.quantity, data = excluded.data, kept_at = now();
end;
$$;

/** Uloží človeku všetky jeho veci vedené v jednej firme (karta sa maže, človek odchádza, firma sa ruší). */
create or replace function public.keep_company_gear(_company_id uuid, _user uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.keep_own_gear('equipment', to_jsonb(e), _user)
  from public.equipment e join public.staff s on s.id = e.owner_staff_id and s.company_id = e.company_id
  where e.company_id = _company_id and e.deleted_at is null and s.member_id = _user;
  perform public.keep_own_gear('case', to_jsonb(c), _user)
  from public.cases c join public.staff s on s.id = c.owner_staff_id and s.company_id = c.company_id
  where c.company_id = _company_id and c.deleted_at is null and s.member_id = _user;
end;
$$;

/** Technika alebo case ide do koša, maže sa alebo mení vlastníka. */
create or replace function public.keep_gear_for_owner()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  _owner uuid;
begin
  if old.deleted_at is null then
    select s.member_id into _owner
    from public.staff s join public.company_members m on m.company_id = s.company_id and m.user_id = s.member_id
    where s.id = old.owner_staff_id and s.company_id = old.company_id;
  end if;
  if tg_op = 'DELETE' then
    -- Spojenie rozdelenej techniky späť: rovnaká vec toho istého vlastníka vo firme ostáva.
    if _owner is not null and not (tg_table_name = 'equipment' and exists (
      select 1 from public.equipment e
      where e.company_id = old.company_id and e.id <> old.id and e.deleted_at is null
        and e.owner_staff_id = old.owner_staff_id and e.kind = old.kind and lower(trim(e.name)) = lower(trim(old.name))
    )) then
      perform public.keep_own_gear(case tg_table_name when 'cases' then 'case' else 'equipment' end, to_jsonb(old), _owner);
    end if;
    return old;
  end if;
  if _owner is null then return new; end if;
  if new.deleted_at is null and (
    -- Vlastník ostáva ten istý, alebo vec dal inému on sám.
    _owner = auth.uid() or exists (select 1 from public.staff s where s.id = new.owner_staff_id and s.member_id = _owner)
  ) then return new; end if;
  perform public.keep_own_gear(case tg_table_name when 'cases' then 'case' else 'equipment' end, to_jsonb(old), _owner);
  return new;
end;
$$;

/** Karta človeka sa maže, človek z firmy odchádza alebo sa ruší celá firma. */
create or replace function public.keep_gear_of_person()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'staff' then
    if old.member_id is not null and public.is_member_of(old.company_id, old.member_id) then
      perform public.keep_company_gear(old.company_id, old.member_id);
    end if;
  elsif tg_table_name = 'company_members' then
    perform public.keep_company_gear(old.company_id, old.user_id);
  else
    perform public.keep_company_gear(old.id, m.user_id) from public.company_members m where m.company_id = old.id;
  end if;
  return old;
end;
$$;

revoke execute on function public.keep_own_gear(text, jsonb, uuid), public.keep_company_gear(uuid, uuid), public.keep_gear_for_owner(), public.keep_gear_of_person()
  from public, anon, authenticated;

drop trigger if exists equipment_keep_for_owner on public.equipment;
create trigger equipment_keep_for_owner after update of deleted_at, owner_staff_id on public.equipment
  for each row when (old.deleted_at is distinct from new.deleted_at or old.owner_staff_id is distinct from new.owner_staff_id)
  execute function public.keep_gear_for_owner();
drop trigger if exists equipment_keep_for_owner_delete on public.equipment;
create trigger equipment_keep_for_owner_delete before delete on public.equipment
  for each row when (old.owner_staff_id is not null and old.deleted_at is null) execute function public.keep_gear_for_owner();
drop trigger if exists cases_keep_for_owner on public.cases;
create trigger cases_keep_for_owner after update of deleted_at, owner_staff_id on public.cases
  for each row when (old.deleted_at is distinct from new.deleted_at or old.owner_staff_id is distinct from new.owner_staff_id)
  execute function public.keep_gear_for_owner();
drop trigger if exists cases_keep_for_owner_delete on public.cases;
create trigger cases_keep_for_owner_delete before delete on public.cases
  for each row when (old.owner_staff_id is not null and old.deleted_at is null) execute function public.keep_gear_for_owner();
drop trigger if exists staff_keep_gear on public.staff;
create trigger staff_keep_gear before delete on public.staff
  for each row when (old.member_id is not null) execute function public.keep_gear_of_person();
drop trigger if exists company_members_keep_gear on public.company_members;
create trigger company_members_keep_gear after delete on public.company_members
  for each row execute function public.keep_gear_of_person();
drop trigger if exists companies_keep_gear on public.companies;
create trigger companies_keep_gear before delete on public.companies
  for each row when (old.demo_owner is null) execute function public.keep_gear_of_person();

/**
 * Dá moju vec, ktorú nemá žiadna moja firma, do firmy, kde som členom. Ak je v tej firme ešte v koši, vráti sa
 * pôvodný záznam aj s fotkou, históriou a QR štítkom; inak vznikne nový. Vráti id techniky alebo case.
 */
create or replace function public.place_own_gear(_id uuid, _company_id uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  k public.personal_gear%rowtype;
  _card uuid;
  _new uuid;
begin
  select * into k from public.personal_gear where id = _id and user_id = auth.uid() for update;
  if k.id is null then
    raise exception 'Táto vec už v Mojej technike nie je' using errcode = 'no_data_found';
  end if;
  -- Overí členstvo vo firme a založí kartu, ak chýba.
  _card := public.my_staff_card(_company_id);
  if k.item = 'equipment' then
    update public.equipment e set deleted_at = null, deleted_by_name = '', owner_staff_id = _card
    where e.id = k.source_id and e.company_id = _company_id and (e.deleted_at is not null or e.owner_staff_id = _card)
    returning e.id into _new;
    if _new is null then
      insert into public.equipment (company_id, owner_staff_id, name, quantity, kind, manufacturer, model, serial_number, attributes, track_units, unit_ids, unit_info, links, purchased_on, note)
      select _company_id, _card, k.name, k.quantity, r.kind, coalesce(r.manufacturer, ''), coalesce(r.model, ''), coalesce(r.serial_number, ''),
        coalesce(r.attributes, '{}'::jsonb), coalesce(r.track_units, false), coalesce(r.unit_ids, '{}'), coalesce(r.unit_info, '{}'::jsonb),
        coalesce(r.links, '[]'::jsonb), r.purchased_on, coalesce(r.note, '')
      from jsonb_populate_record(null::public.equipment, k.data) r
      returning id into _new;
      -- Záznam v koši inej firmy: ak ho tam obnovia, bude to kópia tejto veci, nie druhá vec.
      update public.equipment e set shared_from = _new
      where e.id = k.source_id and e.company_id <> _company_id
        and exists (select 1 from public.staff s where s.id = e.owner_staff_id and s.member_id = auth.uid());
    end if;
  else
    -- Case sa vráti prázdny: čo v ňom bolo, má firma už uložené inde.
    update public.cases c set deleted_at = null, deleted_by_name = '', trashed_content = '{}', owner_staff_id = _card
    where c.id = k.source_id and c.company_id = _company_id and (c.deleted_at is not null or c.owner_staff_id = _card)
    returning c.id into _new;
    if _new is null then
      insert into public.cases (company_id, owner_staff_id, name, kind, note, weight_kg, width_cm, length_cm, depth_cm, rack_units, corners_included, wheels, load_rules)
      select _company_id, _card, k.name, coalesce(r.kind, 'case'), coalesce(r.note, ''), r.weight_kg, r.width_cm, r.length_cm, r.depth_cm,
        r.rack_units, r.corners_included, coalesce(r.wheels, 'none'), coalesce(r.load_rules, '{}')
      from jsonb_populate_record(null::public.cases, k.data) r
      returning id into _new;
    end if;
  end if;
  delete from public.personal_gear where id = k.id;
  return _new;
end;
$$;
revoke execute on function public.place_own_gear(uuid, uuid) from public, anon;
grant execute on function public.place_own_gear(uuid, uuid) to authenticated;

/** Všetky moje osobné údaje naprieč firmami (JSON na stiahnutie); pribudla vlastná technika mimo firiem. */
create or replace function public.export_my_data()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Nie ste prihlásený' using errcode = 'insufficient_privilege';
  end if;
  return jsonb_build_object(
    'exported_at', now(),
    'account', (select to_jsonb(p) from public.profiles p where p.id = uid),
    'personal_profile', (select to_jsonb(pp) - 'user_id' from public.personal_profiles pp where pp.user_id = uid),
    'memberships', coalesce((select jsonb_agg(jsonb_build_object('company', c.name, 'role', m.role)) from public.company_members m join public.companies c on c.id = m.company_id where m.user_id = uid), '[]'::jsonb),
    'staff_cards', coalesce((select jsonb_agg(to_jsonb(s) - 'member_id') from public.staff s where s.member_id = uid), '[]'::jsonb),
    'devices', coalesce((select jsonb_agg(to_jsonb(d) - 'user_id') from public.member_devices d where d.user_id = uid), '[]'::jsonb),
    'home_addresses', coalesce((select jsonb_agg(to_jsonb(h) - 'user_id') from public.member_homes h where h.user_id = uid), '[]'::jsonb),
    'event_attendance', coalesce((select jsonb_agg(to_jsonb(a) - 'user_id') from public.event_attendance a where a.user_id = uid), '[]'::jsonb),
    'work_sessions', coalesce((select jsonb_agg(to_jsonb(w) - 'user_id') from public.work_sessions w where w.user_id = uid), '[]'::jsonb),
    'event_work_logs', coalesce((select jsonb_agg(to_jsonb(l) - 'user_id') from public.event_work_logs l where l.user_id = uid), '[]'::jsonb),
    'push_subscriptions', coalesce((select jsonb_agg(jsonb_build_object('user_agent', ps.user_agent, 'created_at', ps.created_at)) from public.push_subscriptions ps where ps.user_id = uid), '[]'::jsonb),
    'consent_records', coalesce((select jsonb_agg(to_jsonb(cr) - 'user_id') from public.consent_records cr where cr.user_id = uid), '[]'::jsonb),
    'own_gear', coalesce((select jsonb_agg(to_jsonb(g) - 'user_id') from public.personal_gear g where g.user_id = uid), '[]'::jsonb)
  );
end;
$$;
revoke execute on function public.export_my_data() from public, anon;
grant execute on function public.export_my_data() to authenticated;

/**
 * Zmaže môj účet (po potvrdení e-mailom). Oproti 0136: zrušenie prepojení (kto techniku či case pridal) zapisovalo do
 * histórie zmien meno účtu, ktorý sa práve mazal, a mazanie preto zlyhalo každému, kto niečo pridal.
 */
create or replace function public.delete_my_account(_confirm_email text)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  my_email text;
  blocking text;
begin
  if uid is null then
    raise exception 'Nie ste prihlásený' using errcode = 'insufficient_privilege';
  end if;
  select lower(email) into my_email from auth.users where id = uid;
  if my_email is null or lower(trim(coalesce(_confirm_email, ''))) <> my_email then
    raise exception 'Pre potvrdenie napíšte svoj e-mail' using errcode = 'check_violation';
  end if;
  -- Firmy, kde som jediný admin: s ďalšími členmi → odovzdať admina; sám → najprv firmu zmazať.
  select string_agg(c.name, ', ') into blocking
  from public.company_members m
  join public.companies c on c.id = m.company_id
  where m.user_id = uid and m.role = 'admin'
    and not exists (select 1 from public.company_members o where o.company_id = m.company_id and o.role = 'admin' and o.user_id <> uid);
  if blocking is not null then
    raise exception 'Ste jediný admin vo firme: %. Najprv určite iného admina alebo firmu zmažte.', blocking using errcode = 'check_violation';
  end if;
  -- Karta zamestnanca vo firme ostane (je to záznam firmy), len už bez prepojenia na účet – musí mať meno.
  update public.staff s
     set name = coalesce(nullif(trim(s.name), ''), nullif(trim((select p.full_name from public.profiles p where p.id = uid)), ''), 'Bývalý člen')
   where s.member_id = uid;
  -- Odtiaľto koná systém, nie účet, ktorý zaniká (platí do konca tejto transakcie).
  perform set_config('request.jwt.claims', '', true), set_config('request.jwt.claim.sub', '', true);
  delete from auth.users where id = uid;
end;
$$;
revoke execute on function public.delete_my_account(text) from public, anon;
grant execute on function public.delete_my_account(text) to authenticated;

notify pgrst, 'reload schema';
