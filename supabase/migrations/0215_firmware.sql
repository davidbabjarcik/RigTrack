-- 0215: Firmvér techniky. (1) verzia pri položke alebo kuse, (2) sledované modely firmy – najnovšia verzia a stránka
-- výrobcu, (3) robot: raz za týždeň stiahne stránku (len z povolených domén výrobcov), skúsi v nej nájsť číslo verzie
-- a pri novšej pošle upozornenie. Novú verziu nikdy nezapíše sám – potvrdí ju človek. Stránku, ktorá sa nedá prečítať
-- (načítava sa JavaScriptom alebo blokuje roboty), neobchádza: raz za mesiac pripomenie ručnú kontrolu.
-- Čítanie: equipment.view, zápis: equipment.edit.

-- Povolené stránky výrobcov (len https, len tieto domény a ich subdomény).
create or replace function public.firmware_url_allowed(_url text)
returns boolean language sql immutable set search_path = '' as $$
  select char_length(_url) <= 500 and _url ~* ('^https://([a-z0-9-]+\.)*('
    || 'shure\.com|pioneerdj\.com|alphatheta\.com|sennheiser\.com|sennheiser-sites\.com|neumann\.com|audio-technica\.com|'
    || 'behringer\.com|midasconsoles\.com|musictribe\.com|allen-heath\.com|digico\.biz|soundcraft\.com|yamaha\.com|'
    || 'yamahaproaudio\.com|steinberg\.net|rcf\.it|dbtechnologies\.com|l-acoustics\.com|d-and-b\.com|jblpro\.com|'
    || 'crownaudio\.com|powersoft\.com|lab-gruppen\.com|wisycom\.com|lectrosonics\.com|rode\.com|denondj\.com|rane\.com|'
    || 'native-instruments\.com|serato\.com|roland\.com|ma-lighting\.com|avolites\.com|chamsys\.co\.uk|robe\.cz|'
    || 'claypaky\.com|martin\.com|chauvetprofessional\.com|chauvetdj\.com|elationlighting\.com|adj\.com|ayrton\.eu|'
    || 'glp\.de|blackmagicdesign\.com|novastar\.tech|luminex\.be|obsidiancontrol\.com|github\.com'
    || ')(:443)?(/[^[:space:]]*)?$')
$$;

-- Porovnanie verzií po číslach (2.10 > 2.9); nečíselné časti sa ignorujú.
create or replace function public.firmware_version_parts(_version text)
returns integer[] language sql immutable set search_path = '' as $$
  select coalesce(array_agg(m[1]::integer order by n), '{}') from regexp_matches(coalesce(_version, ''), '(\d{1,6})', 'g') with ordinality as x(m, n)
$$;

-- 1) Verzia pri technike: unit 0 = celá položka (všetky kusy), inak číslo kusu.
create table if not exists public.equipment_firmware (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  equipment_id uuid not null,
  unit integer not null default 0 check (unit between 0 and 100000),
  version text not null check (char_length(trim(version)) between 1 and 40),
  updated_on date not null default current_date,
  updated_by uuid default auth.uid() references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  unique (equipment_id, unit),
  foreign key (company_id, equipment_id) references public.equipment (company_id, id) on delete cascade
);
create index if not exists equipment_firmware_company_idx on public.equipment_firmware (company_id, equipment_id);
create index if not exists equipment_firmware_updated_by_idx on public.equipment_firmware (updated_by);
alter table public.equipment_firmware enable row level security;
drop policy if exists equipment_firmware_select on public.equipment_firmware;
create policy equipment_firmware_select on public.equipment_firmware for select to authenticated using (public.can(company_id, 'equipment.view'));
drop policy if exists equipment_firmware_insert on public.equipment_firmware;
create policy equipment_firmware_insert on public.equipment_firmware for insert to authenticated with check (public.can(company_id, 'equipment.edit'));
drop policy if exists equipment_firmware_update on public.equipment_firmware;
create policy equipment_firmware_update on public.equipment_firmware for update to authenticated
  using (public.can(company_id, 'equipment.edit')) with check (public.can(company_id, 'equipment.edit'));
drop policy if exists equipment_firmware_delete on public.equipment_firmware;
create policy equipment_firmware_delete on public.equipment_firmware for delete to authenticated using (public.can(company_id, 'equipment.edit'));
drop policy if exists mfa_required on public.equipment_firmware;
create policy mfa_required on public.equipment_firmware as restrictive for all to authenticated
  using ((select public.mfa_ok())) with check ((select public.mfa_ok()));
revoke all on public.equipment_firmware from anon, authenticated;
grant select, delete on public.equipment_firmware to authenticated;
grant insert (company_id, equipment_id, unit, version, updated_on) on public.equipment_firmware to authenticated;
grant update (version, updated_on) on public.equipment_firmware to authenticated;

create or replace function public.equipment_firmware_stamp()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.version := trim(new.version);
  if new.updated_on > current_date then new.updated_on := current_date; end if;
  new.updated_by := auth.uid();
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists equipment_firmware_stamp on public.equipment_firmware;
create trigger equipment_firmware_stamp before insert or update on public.equipment_firmware
  for each row execute function public.equipment_firmware_stamp();
revoke execute on function public.equipment_firmware_stamp() from public, anon, authenticated;

-- 2) Sledovaný model firmy: najnovšia verzia, stránka výrobcu a výsledok poslednej kontroly robota.
create table if not exists public.firmware_models (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  manufacturer text not null check (char_length(trim(manufacturer)) between 1 and 80),
  model text not null default '' check (char_length(model) <= 80),
  latest_version text not null default '' check (char_length(latest_version) <= 40),
  url text not null default '' check (url = '' or public.firmware_url_allowed(url)),
  note text not null default '' check (char_length(note) <= 300),
  -- Robot (stĺpce mení len server):
  check_status text not null default 'new' check (check_status in ('new', 'ok', 'newer', 'changed', 'unreadable', 'blocked', 'failed')),
  checked_at timestamptz,
  page_hash text,
  detected_version text check (char_length(detected_version) <= 40),
  detected_at timestamptz,
  pending_request bigint,
  pending_since timestamptz,
  reminded_at timestamptz,
  updated_by uuid default auth.uid() references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);
create unique index if not exists firmware_models_key on public.firmware_models (company_id, lower(manufacturer), lower(model));
create index if not exists firmware_models_pending_idx on public.firmware_models (pending_request) where pending_request is not null;
create index if not exists firmware_models_updated_by_idx on public.firmware_models (updated_by);
alter table public.firmware_models enable row level security;
drop policy if exists firmware_models_select on public.firmware_models;
create policy firmware_models_select on public.firmware_models for select to authenticated using (public.can(company_id, 'equipment.view'));
drop policy if exists firmware_models_insert on public.firmware_models;
create policy firmware_models_insert on public.firmware_models for insert to authenticated with check (public.can(company_id, 'equipment.edit'));
drop policy if exists firmware_models_update on public.firmware_models;
create policy firmware_models_update on public.firmware_models for update to authenticated
  using (public.can(company_id, 'equipment.edit')) with check (public.can(company_id, 'equipment.edit'));
drop policy if exists firmware_models_delete on public.firmware_models;
create policy firmware_models_delete on public.firmware_models for delete to authenticated using (public.can(company_id, 'equipment.edit'));
drop policy if exists mfa_required on public.firmware_models;
create policy mfa_required on public.firmware_models as restrictive for all to authenticated
  using ((select public.mfa_ok())) with check ((select public.mfa_ok()));
revoke all on public.firmware_models from anon, authenticated;
grant select, delete on public.firmware_models to authenticated;
grant insert (company_id, manufacturer, model, latest_version, url, note) on public.firmware_models to authenticated;
grant update (latest_version, url, note) on public.firmware_models to authenticated;

-- Pri zmene stránky sa kontrola začne odznova; potvrdená nájdená verzia sa z návrhu zmaže.
create or replace function public.firmware_models_stamp()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.manufacturer := trim(new.manufacturer);
  new.model := trim(new.model);
  new.latest_version := trim(new.latest_version);
  new.url := trim(new.url);
  if tg_op = 'INSERT' or new.url is distinct from old.url then
    new.check_status := 'new';
    new.checked_at := null;
    new.page_hash := null;
    new.detected_version := null;
    new.detected_at := null;
    new.pending_request := null;
    new.pending_since := null;
  end if;
  if new.detected_version is not null and new.latest_version <> ''
     and public.firmware_version_parts(new.detected_version) <= public.firmware_version_parts(new.latest_version) then
    new.detected_version := null;
    new.detected_at := null;
    if new.check_status = 'newer' then new.check_status := 'ok'; end if;
  end if;
  new.updated_by := auth.uid();
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists firmware_models_stamp on public.firmware_models;
create trigger firmware_models_stamp before insert or update of latest_version, url, note on public.firmware_models
  for each row when (pg_trigger_depth() = 0)
  execute function public.firmware_models_stamp();
revoke execute on function public.firmware_models_stamp() from public, anon, authenticated;

-- 3) Robot. Spustenie: stiahne stránky, ktoré sa 6 dní nekontrolovali (najviac 40 naraz).
create or replace function public.firmware_check_start(_only uuid default null)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  r record;
  _count integer := 0;
begin
  for r in
    select id, url from public.firmware_models
    where url <> '' and public.firmware_url_allowed(url) and pending_request is null
      and (_only is null or id = _only)
      and (_only is not null or checked_at is null or checked_at < now() - interval '6 days')
    order by checked_at nulls first
    limit 40
  loop
    update public.firmware_models
    set pending_request = net.http_get(
          url := r.url,
          headers := jsonb_build_object('User-Agent', 'RigTrack firmware check (weekly; one request per model)'),
          timeout_milliseconds := 15000),
        pending_since = now()
    where id = r.id;
    _count := _count + 1;
  end loop;
  return _count;
end;
$$;
revoke execute on function public.firmware_check_start(uuid) from public, anon, authenticated;

-- Najvyššia verzia v texte stránky (pri slovách firmware / version / ver. / v).
create or replace function public.firmware_find_version(_text text)
returns text language sql immutable set search_path = '' as $$
  select v from (
    select m[1] as v from regexp_matches(coalesce(_text, ''), '\m(?:firmware(?:[[:space:]]+version)?|version|verzia|ver\.?|v)[[:space:]]*:?[[:space:]]*v?([0-9]{1,3}(?:\.[0-9]{1,4}){1,3})', 'gi') as m
  ) s
  order by public.firmware_version_parts(v) desc
  limit 1
$$;

-- Zber odpovedí: verzia, zmena stránky, upozornenie pri novšej verzii; mesačná pripomienka pri nečitateľnej stránke.
create or replace function public.firmware_check_collect()
returns integer language plpgsql security definer set search_path = '' as $$
declare
  r record;
  _resp record;
  _text text;
  _hash text;
  _found text;
  _status text;
  _member uuid;
  _count integer := 0;
begin
  for r in select * from public.firmware_models where pending_request is not null loop
    select status_code, content, timed_out into _resp from net._http_response where id = r.pending_request;
    if not found then
      -- Odpoveď neprišla do hodiny: zlyhanie, skúsi sa pri ďalšej kontrole.
      if r.pending_since < now() - interval '1 hour' then
        update public.firmware_models set pending_request = null, pending_since = null, checked_at = now(), check_status = 'failed' where id = r.id;
      end if;
      continue;
    end if;
    _found := null;
    _hash := r.page_hash;
    if _resp.status_code in (401, 403, 429) then
      _status := 'blocked';
    elsif coalesce(_resp.timed_out, false) or _resp.status_code is null or _resp.status_code not between 200 and 299 or _resp.content is null then
      _status := 'failed';
    else
      _text := left(_resp.content, 3000000);
      _text := regexp_replace(_text, '<(script|style|noscript)[^>]*>.*?</\1>', ' ', 'gi');
      _text := regexp_replace(_text, '<[^>]+>', ' ', 'g');
      _text := regexp_replace(_text, '[[:space:]]+', ' ', 'g');
      _found := public.firmware_find_version(_text);
      _hash := md5(_text);
      if _found is null then
        _status := case when char_length(_text) < 4000 or r.page_hash is null or r.page_hash = _hash then 'unreadable' else 'changed' end;
      elsif r.latest_version = '' or public.firmware_version_parts(_found) > public.firmware_version_parts(r.latest_version) then
        _status := 'newer';
      else
        _status := 'ok';
        _found := null;
      end if;
    end if;

    update public.firmware_models
    set pending_request = null, pending_since = null, checked_at = now(), check_status = _status, page_hash = _hash,
        detected_version = case when _status = 'newer' then _found else detected_version end,
        detected_at = case when _status = 'newer' and _found is distinct from r.detected_version then now() else detected_at end
    where id = r.id;

    -- Upozornenie len raz na každú nájdenú verziu.
    if _status = 'newer' and _found is distinct from r.detected_version then
      for _member in select m.user_id from public.company_members m where m.company_id = r.company_id and public.user_can(r.company_id, m.user_id, 'equipment.edit') loop
        insert into public.notifications (user_id, company_id, title, body, url)
        values (_member, r.company_id, left('Nový firmvér? ' || trim(r.manufacturer || ' ' || r.model) || ' ' || _found, 120),
          'Overte na stránke výrobcu a potvrďte v Technika → Firmvér.', '/equipment/firmware');
        _count := _count + 1;
      end loop;
    end if;
  end loop;

  -- Stránky, ktoré robot neprečíta: raz za 30 dní pripomenúť ručnú kontrolu.
  for r in
    select * from public.firmware_models
    where check_status in ('unreadable', 'blocked') and (reminded_at is null or reminded_at < now() - interval '30 days')
  loop
    for _member in select m.user_id from public.company_members m where m.company_id = r.company_id and public.user_can(r.company_id, m.user_id, 'equipment.edit') loop
      insert into public.notifications (user_id, company_id, title, body, url)
      values (_member, r.company_id, left('Skontrolujte firmvér: ' || trim(r.manufacturer || ' ' || r.model), 120),
        'Stránku výrobcu nevie RigTrack prečítať automaticky – pozrite ju ručne.', '/equipment/firmware');
      _count := _count + 1;
    end loop;
    update public.firmware_models set reminded_at = now() where id = r.id;
  end loop;
  return _count;
end;
$$;
revoke execute on function public.firmware_check_collect() from public, anon, authenticated;

-- „Skontrolovať teraz“ z appky: kto upravuje techniku, najviac raz za hodinu pre model.
create or replace function public.request_firmware_check(_model_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  m record;
begin
  select company_id, url, checked_at, pending_request into m from public.firmware_models where id = _model_id;
  if m.company_id is null or not public.can(m.company_id, 'equipment.edit') then
    raise exception 'Model neexistuje alebo nemáte oprávnenie' using errcode = 'insufficient_privilege';
  end if;
  if m.url = '' then
    raise exception 'Najprv zadajte stránku výrobcu s firmvérom' using errcode = 'check_violation';
  end if;
  if m.pending_request is not null or (m.checked_at is not null and m.checked_at > now() - interval '1 hour') then
    raise exception 'Kontrola prebehla nedávno – skúste o hodinu' using errcode = 'check_violation';
  end if;
  perform public.firmware_check_start(_model_id);
end;
$$;
revoke execute on function public.request_firmware_check(uuid) from public, anon;
grant execute on function public.request_firmware_check(uuid) to authenticated;

revoke execute on function public.firmware_url_allowed(text) from public, anon;
grant execute on function public.firmware_url_allowed(text) to authenticated;
revoke execute on function public.firmware_version_parts(text) from public, anon;
grant execute on function public.firmware_version_parts(text) to authenticated;
revoke execute on function public.firmware_find_version(text) from public, anon, authenticated;

-- Plánovač: spustenie denne ráno (každý model raz za ~týždeň), zber každých 10 minút.
do $$
begin
  create extension if not exists pg_cron;
  perform cron.unschedule(jobid) from cron.job where jobname in ('rigtrack-firmware-start', 'rigtrack-firmware-collect');
  perform cron.schedule('rigtrack-firmware-start', '20 5 * * *', 'select public.firmware_check_start()');
  perform cron.schedule('rigtrack-firmware-collect', '*/10 * * * *', 'select public.firmware_check_collect()');
exception when others then
  raise notice 'pg_cron / pg_net nie je k dispozícii – firmvér sa bude kontrolovať len ručne';
end;
$$;
