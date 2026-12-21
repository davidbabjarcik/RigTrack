-- 0220: Komu sa po hodnotení ukážu odkazy na recenzie firmy (Google, Facebook, web). Predvolene každému klientovi –
-- Google nedovoľuje žiadať recenzie len od spokojných. Admin si v Nastaveniach môže zvoliť len 4–5 hviezdičiek
-- (review_links_min_stars = 4). Rozhoduje databáza: odkazy, ktoré klient nemá vidieť, mu get_event_rating nepošle.

alter table public.companies add column if not exists review_links_min_stars smallint not null default 1;
alter table public.companies drop constraint if exists companies_review_links_min_stars_check;
alter table public.companies add constraint companies_review_links_min_stars_check check (review_links_min_stars between 1 and 5);
grant update (review_links_min_stars) on public.companies to authenticated;

create or replace function public.get_event_rating(_token uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'event', e.name, 'startsOn', e.starts_on, 'endsOn', e.ends_on, 'companyName', co.name,
    'logoPath', co.logo_path, 'logoStyle', co.logo_style,
    'stars', r.stars, 'comment', r.comment, 'ratedAt', r.rated_at, 'canEdit', x.editable,
    'name', case when x.editable then r.author_name else '' end,
    'company', case when x.editable then r.author_company else '' end,
    'contact', case when x.editable then r.author_contact else '' end,
    'links', case when coalesce(r.stars, 0) >= co.review_links_min_stars then jsonb_build_object(
      'google', public.safe_review_link(co.review_links -> 'google'),
      'facebook', public.safe_review_link(co.review_links -> 'facebook'),
      'web', public.safe_review_link(co.review_links -> 'web')
    ) else jsonb_build_object('google', '', 'facebook', '', 'web', '') end
  )
  from public.event_ratings r
  join public.events e on e.company_id = r.company_id and e.id = r.event_id
  join public.companies co on co.id = r.company_id
  cross join lateral (select coalesce(r.rated_at > now() - interval '30 days', false) as editable) x
  where _token is not null and r.token = _token;
$$;
revoke execute on function public.get_event_rating(uuid) from public;
grant execute on function public.get_event_rating(uuid) to anon, authenticated;
