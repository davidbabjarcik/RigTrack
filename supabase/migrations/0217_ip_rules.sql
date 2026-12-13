-- 0217: Pravidlá prideľovania IP v sieti – ktorá technika dostane adresu z ktorého rozsahu (poradie v sieti, napr. 10–19
-- pulty, 100–199 svetlá). Prázdny zoznam = appka použije predvolené pravidlá. Upravuje ten, kto smie upravovať siete
-- (rovnako ako ostatné stĺpce siete); čítať ich môže každý člen – nie sú v nich adresy ani heslá.

alter table public.wifi_networks add column if not exists ip_rules jsonb not null default '[]'::jsonb;
alter table public.wifi_networks drop constraint if exists wifi_networks_ip_rules_check;
alter table public.wifi_networks add constraint wifi_networks_ip_rules_check
  check (jsonb_typeof(ip_rules) = 'array' and jsonb_array_length(ip_rules) <= 40 and pg_column_size(ip_rules) <= 8000);
grant select (ip_rules), update (ip_rules) on public.wifi_networks to authenticated;
