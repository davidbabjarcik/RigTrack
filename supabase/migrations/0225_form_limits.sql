-- RigTrack 14.9: formuláre sa nedajú použiť na zahltenie upozorneniami a e-mailmi.
--
-- 1) Odpoveď na pozvánku do posádky: tá istá odpoveď znova nič nespraví a na jednu pozvánku príde najviac 10 upozornení.
-- 2) Hlásenie chyby posiela e-mail: jeden človek ich pošle najviac 10 za hodinu, čas vzniku určuje databáza.
-- 3) Odpoveď na ponuku: dve súbežné odoslania nevytvoria dve upozornenia.

alter table public.event_crew add column if not exists response_notices smallint not null default 0;

create or replace function public.respond_crew_invite(_token uuid, _response text, _note text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  c public.event_crew%rowtype;
  e public.events%rowtype;
  _who text;
  _clean text;
begin
  select * into c from public.event_crew where _token is not null and invite_token = _token for update;
  if not found then
    raise exception 'Pozvánka sa nenašla' using errcode = 'no_data_found';
  end if;
  select * into e from public.events where company_id = c.company_id and id = c.event_id;
  if e.status = 'cancelled' or e.ends_on < (now() at time zone 'Europe/Bratislava')::date then
    raise exception 'Event už skončil alebo je zrušený' using errcode = 'check_violation';
  end if;
  if _response not in ('yes', 'no') then
    raise exception 'Neplatná odpoveď' using errcode = 'check_violation';
  end if;
  if _response = 'no' and char_length(trim(coalesce(_note, ''))) not between 1 and 300 then
    raise exception 'Napíšte, prečo nemôžete' using errcode = 'check_violation';
  end if;
  _clean := case when _response = 'no' then left(trim(_note), 300) else '' end;
  -- Tá istá odpoveď znova nič nemení ani neposiela.
  if c.response = _response and c.response_note = _clean then
    return;
  end if;
  update public.event_crew
    set response = _response, response_note = _clean, response_notices = least(c.response_notices + 1, 10)
    where id = c.id;
  -- Odkaz sa dá otvoriť bez prihlásenia, preto má počet upozornení strop.
  if c.response_notices >= 10 then
    return;
  end if;
  _who := coalesce(nullif(trim(c.name), ''), (select nullif(trim(p.full_name), '') from public.profiles p where p.id = c.member_id), 'Človek z posádky');
  insert into public.notifications (user_id, company_id, title, body, url)
  select m.user_id, c.company_id,
    left(_who || case when _response = 'yes' then ' potvrdil(a) ' else ' nemôže na ' end || e.name, 120),
    _clean,
    '/events/' || e.id || '?tab=crew'
  from public.company_members m
  where m.company_id = c.company_id and public.user_can(c.company_id, m.user_id, 'events.edit');
end;
$$;

create or replace function public.stamp_bug_report()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.reporter_id := auth.uid();
  new.reporter_name := public.actor_name();
  new.status := 'new';
  new.notified_at := null;
  new.created_at := now();
  -- Každé hlásenie posiela e-mail, preto má jeden človek strop za hodinu.
  if (select count(*) from public.bug_reports b where b.reporter_id = new.reporter_id and b.created_at > now() - interval '1 hour') >= 10 then
    raise exception 'Priveľa hlásení za krátky čas, skúste to o hodinu' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create or replace function public.respond_shared_offer(_token uuid, _accept boolean, _note text default '')
returns void language plpgsql security definer set search_path = '' as $$
declare
  q public.quotes%rowtype;
begin
  select * into q from public.quotes where _token is not null and share_token = _token for update;
  if not found then
    raise exception 'Ponuka sa nenašla' using errcode = 'no_data_found';
  end if;
  if q.responded_at is not null then
    raise exception 'Na ponuku už bolo odpovedané' using errcode = 'check_violation';
  end if;
  update public.quotes
    set status = case when _accept then 'accepted' else 'rejected' end, responded_at = now(), response_note = left(coalesce(_note, ''), 1000)
    where id = q.id;
  if q.created_by is not null then
    insert into public.notifications (user_id, company_id, title, body, url)
    values (
      q.created_by, q.company_id,
      left((case when _accept then 'Ponuka prijatá: ' else 'Ponuka odmietnutá: ' end) || coalesce(nullif(q.title, ''), q.number), 120),
      left(concat_ws(' · ', nullif(q.client ->> 'name', ''), nullif(_note, '')), 300),
      '/offers/' || q.id
    );
  end if;
end;
$$;
