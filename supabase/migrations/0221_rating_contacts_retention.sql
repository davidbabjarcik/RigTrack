-- 0221: Meno, firma a kontakt klienta z hodnotenia sa vymažú najneskôr 24 mesiacov po hodnotení; hviezdičky a text ostanú.
-- Upozornenia z hodnotení nesú meno klienta v texte, preto sa po 24 mesiacoch mažú aj tie.
-- Funkciu spúšťa len plánovač (pg_cron, beží ako vlastník); klienti ani členovia firiem ju nemôžu zavolať.

create or replace function public.clear_old_rating_contacts()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  _rows integer := 0;
begin
  update public.event_ratings
     set author_name = '', author_company = '', author_contact = ''
   where rated_at < now() - interval '24 months'
     and (author_name <> '' or author_company <> '' or author_contact <> '');
  get diagnostics _rows = row_count;

  delete from public.notifications
   where created_at < now() - interval '24 months'
     and (title like 'Hodnotenie %' or title like 'Upravené hodnotenie %');

  return _rows;
end;
$$;

revoke execute on function public.clear_old_rating_contacts() from public, anon, authenticated;

do $$
begin
  create extension if not exists pg_cron;
  perform cron.unschedule(jobid) from cron.job where jobname = 'rigtrack-clear-rating-contacts';
  perform cron.schedule('rigtrack-clear-rating-contacts', '45 3 * * *', 'select public.clear_old_rating_contacts()');
exception when others then
  raise notice 'pg_cron nie je k dispozícii – meno a kontakt z hodnotení sa nemažú samy';
end;
$$;
