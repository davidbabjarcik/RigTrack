-- 0219: Hodnotenie od klienta – autor, úprava a zmazanie.
-- Klient pri hodnotení nechá meno, e-mail alebo telefón a prípadne firmu. Cez ten istý odkaz ho môže do 30 dní
-- upraviť; firma uvidí, že je upravené, a príde jej upozornenie. Admin môže hodnotenie zmazať – zanikne aj odkaz, nový
-- sa dá vytvoriť a zmazanie sa zapíše do histórie. Obsah hodnotenia firma prepísať nevie, tabuľku nikto nemení priamo.
--
-- Tajný odkaz (token) sa odteraz dá použiť aj na úpravu a kontakt je osobný údaj, preto ich už neprečíta každý, kto
-- vidí eventy: dostane ich len ten, kto upravuje eventy, cez event_rating_private. Nový stĺpec tabuľky treba povoliť
-- zvlášť (grant select (stĺpec) on public.event_ratings to authenticated).

alter table public.event_ratings add column if not exists edited_at timestamptz;
alter table public.event_ratings add column if not exists author_name text not null default '';
alter table public.event_ratings add column if not exists author_company text not null default '';
alter table public.event_ratings add column if not exists author_contact text not null default '';
alter table public.event_ratings drop constraint if exists event_ratings_author_check;
alter table public.event_ratings add constraint event_ratings_author_check
  check (char_length(author_name) <= 120 and char_length(author_company) <= 160 and char_length(author_contact) <= 160);

revoke select on public.event_ratings from authenticated;
grant select (company_id, event_id, stars, comment, rated_at, edited_at, author_name, author_company, created_by, created_at)
  on public.event_ratings to authenticated;

/** Tajný odkaz a kontakt klienta – len pre toho, kto upravuje eventy (inak null). */
create or replace function public.event_rating_private(_event_id uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('token', r.token, 'contact', r.author_contact)
  from public.events e
  join public.event_ratings r on r.company_id = e.company_id and r.event_id = e.id
  where e.id = _event_id and public.can(e.company_id, 'events.edit');
$$;
revoke execute on function public.event_rating_private(uuid) from public, anon;
grant execute on function public.event_rating_private(uuid) to authenticated;

-- Pre klienta: meno, firmu a kontakt vráti len kým sa dá hodnotenie upraviť (predvyplnenie), potom už nie.
create or replace function public.get_event_rating(_token uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'event', e.name, 'startsOn', e.starts_on, 'endsOn', e.ends_on, 'companyName', co.name,
    'logoPath', co.logo_path, 'logoStyle', co.logo_style,
    'stars', r.stars, 'comment', r.comment, 'ratedAt', r.rated_at, 'canEdit', x.editable,
    'name', case when x.editable then r.author_name else '' end,
    'company', case when x.editable then r.author_company else '' end,
    'contact', case when x.editable then r.author_contact else '' end,
    'links', jsonb_build_object(
      'google', public.safe_review_link(co.review_links -> 'google'),
      'facebook', public.safe_review_link(co.review_links -> 'facebook'),
      'web', public.safe_review_link(co.review_links -> 'web')
    )
  )
  from public.event_ratings r
  join public.events e on e.company_id = r.company_id and e.id = r.event_id
  join public.companies co on co.id = r.company_id
  cross join lateral (select coalesce(r.rated_at > now() - interval '30 days', false) as editable) x
  where _token is not null and r.token = _token;
$$;
revoke execute on function public.get_event_rating(uuid) from public;
grant execute on function public.get_event_rating(uuid) to anon, authenticated;

-- Nové parametre majú predvolenú hodnotu, aby fungovala aj stránka zo staršej verzie (bez mena a kontaktu).
drop function if exists public.rate_event(uuid, integer, text);
create or replace function public.rate_event(
  _token uuid, _stars integer, _comment text, _name text default null, _company text default null, _contact text default null
)
returns void language plpgsql security definer set search_path = '' as $$
declare
  r public.event_ratings%rowtype;
  _event text;
  _text text := left(trim(coalesce(_comment, '')), 1000);
  _who text := left(trim(regexp_replace(coalesce(_name, ''), '\s+', ' ', 'g')), 120);
  _firm text := left(trim(regexp_replace(coalesce(_company, ''), '\s+', ' ', 'g')), 160);
  _reach text := left(trim(regexp_replace(coalesce(_contact, ''), '\s+', ' ', 'g')), 160);
begin
  select * into r from public.event_ratings where _token is not null and token = _token for update;
  if not found then
    raise exception 'Hodnotenie sa nenašlo' using errcode = 'no_data_found';
  end if;
  if r.rated_at <= now() - interval '30 days' then
    raise exception 'Hodnotenie sa dá upraviť len 30 dní' using errcode = 'check_violation';
  end if;
  if _stars is null or _stars not between 1 and 5 then
    raise exception 'Vyberte 1 až 5 hviezdičiek' using errcode = 'check_violation';
  end if;
  if _name is null and _contact is null then
    _who := r.author_name;
    _firm := r.author_company;
    _reach := r.author_contact;
  elsif _who = '' then
    raise exception 'Napíšte svoje meno' using errcode = 'check_violation';
  elsif _reach !~ '[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]{2,}' and char_length(regexp_replace(_reach, '[^0-9]', '', 'g')) < 6 then
    raise exception 'Napíšte e-mail alebo telefónne číslo' using errcode = 'check_violation';
  end if;
  if r.rated_at is not null and (r.stars, r.comment, r.author_name, r.author_company, r.author_contact) = (_stars, _text, _who, _firm, _reach) then
    return;
  end if;

  update public.event_ratings
     set stars = _stars, comment = _text, author_name = _who, author_company = _firm, author_contact = _reach,
         rated_at = coalesce(r.rated_at, now()), edited_at = case when r.rated_at is null then null else now() end
   where company_id = r.company_id and event_id = r.event_id;

  -- Pri opakovaných úpravách najviac jedno upozornenie za 10 minút. Kontakt sa do upozornenia nedáva.
  if r.edited_at > now() - interval '10 minutes' then
    return;
  end if;
  select name into _event from public.events where company_id = r.company_id and id = r.event_id;
  insert into public.notifications (user_id, company_id, title, body, url)
  select m.user_id, r.company_id,
    left(case when r.rated_at is null then 'Hodnotenie ' else 'Upravené hodnotenie ' end || repeat('★', _stars) || repeat('☆', 5 - _stars) || ': ' || _event, 120),
    left(concat_ws(': ', nullif(concat_ws(', ', nullif(_who, ''), nullif(_firm, '')), ''), nullif(_text, '')), 300),
    '/events/' || r.event_id
  from public.company_members m
  where m.company_id = r.company_id and public.user_can(r.company_id, m.user_id, 'events.edit');
end;
$$;
revoke execute on function public.rate_event(uuid, integer, text, text, text, text) from public;
grant execute on function public.rate_event(uuid, integer, text, text, text, text) to anon, authenticated;

/** Admin zmaže hodnotenie od klienta aj s odkazom; v histórii ostane, kto a pri ktorom evente (bez mena klienta). */
create or replace function public.delete_event_rating(_event_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  _company uuid;
  _name text;
  _stars smallint;
begin
  select company_id, name into _company, _name from public.events where id = _event_id;
  if _company is null or not public.has_role(_company, 'admin') then
    raise exception 'Hodnotenie môže zmazať len admin' using errcode = 'insufficient_privilege';
  end if;
  delete from public.event_ratings where company_id = _company and event_id = _event_id returning stars into _stars;
  if not found then
    raise exception 'Hodnotenie sa nenašlo' using errcode = 'no_data_found';
  end if;
  insert into public.audit_log (company_id, actor_id, actor_name, action, entity, entity_id, label)
  values (
    _company, auth.uid(),
    coalesce((select coalesce(nullif(trim(p.full_name), ''), p.email) from public.profiles p where p.id = auth.uid()), ''),
    'delete', 'event_ratings', _event_id, left(_name, 190) || coalesce(' (' || _stars || '/5)', '')
  );
end;
$$;
revoke execute on function public.delete_event_rating(uuid) from public, anon;
grant execute on function public.delete_event_rating(uuid) to authenticated;
