-- RigTrack 14.16: dobropisy k nákupom a presnejšie štatistiky nákupov.
-- Dobropis znižuje cenu nákupu. Počet kusov v technike sa ním nemení – reklamovaný kus často ostane vo firme.

-- 1) Suma podľa dokladu a zľava. Ceny za kus sú zaokrúhlené na centy, ich súčet sa preto môže o centy líšiť.
alter table public.orders add column if not exists document_total numeric(12, 2);
alter table public.orders add column if not exists discount numeric(12, 2) not null default 0;
alter table public.orders drop constraint if exists orders_document_total_check;
alter table public.orders add constraint orders_document_total_check check (document_total >= 0);
alter table public.orders drop constraint if exists orders_discount_check;
alter table public.orders add constraint orders_discount_check check (discount >= 0);

-- 2) Doprava, poštovné a poplatky sú vlastný druh položky, aby sa dali v štatistikách spočítať.
-- Vlastný druh má aj hlavička setu, náhrada a platba vopred: technika k nim je z iného riadku alebo dokladu.
-- Pri ďalšom nákupe toho istého tovaru sa tak nepletú s tovarom, ktorý sa do techniky nemá pridávať nikdy.
alter table public.order_items drop constraint if exists order_items_mode_check;
alter table public.order_items add constraint order_items_mode_check check (mode in ('none', 'separate', 'bulk', 'existing', 'link', 'covered', 'shipping'));

create or replace function public.create_order(_company_id uuid, _order jsonb, _items jsonb)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  _order_id uuid;
  _item jsonb;
  _item_id uuid;
  _equipment_id uuid;
  _equipment_name text;
  _category_id uuid;
  _kind text;
  _attributes jsonb;
  _qty integer;
  _mode text;
  _units integer[];
  _position integer := 0;
begin
  if jsonb_typeof(_items) is distinct from 'array' or jsonb_array_length(_items) = 0 then
    raise exception 'Objednávka musí mať aspoň jednu položku' using errcode = 'check_violation';
  end if;

  insert into public.orders (company_id, supplier, order_number, ordered_at, currency, note, source, seller, document_total, discount)
  values (
    _company_id,
    trim(_order ->> 'supplier'),
    coalesce(trim(_order ->> 'order_number'), ''),
    coalesce((_order ->> 'ordered_at')::date, current_date),
    coalesce(_order ->> 'currency', 'EUR'),
    coalesce(trim(_order ->> 'note'), ''),
    coalesce(nullif(_order ->> 'source', ''), 'shop'),
    coalesce(trim(_order ->> 'seller'), ''),
    (_order ->> 'document_total')::numeric,
    coalesce((_order ->> 'discount')::numeric, 0)
  )
  returning id into _order_id;

  for _item in select * from jsonb_array_elements(_items) loop
    _qty := (_item ->> 'quantity')::integer;
    _mode := coalesce(_item ->> 'mode', 'none');
    _category_id := nullif(_item ->> 'category_id', '')::uuid;
    _kind := coalesce(nullif(_item ->> 'kind', ''), 'general');
    _attributes := coalesce(_item -> 'attributes', '{}'::jsonb);

    insert into public.order_items (company_id, order_id, position, name, quantity, unit_price, article_number, mode, category_id)
    values (
      _company_id, _order_id, _position, trim(_item ->> 'name'), _qty,
      coalesce((_item ->> 'unit_price')::numeric, 0),
      coalesce(trim(_item ->> 'article_number'), ''),
      _mode, _category_id
    )
    returning id into _item_id;
    _position := _position + 1;

    _equipment_name := left(coalesce(nullif(trim(_item ->> 'equipment_name'), ''), trim(_item ->> 'name')), 120);

    if _mode = 'separate' then
      if _qty > 200 then
        raise exception 'Samostatne možno naraz založiť najviac 200 kusov' using errcode = 'check_violation';
      end if;
      for _n in 1 .. _qty loop
        insert into public.equipment (company_id, name, category_id, kind, attributes)
        values (_company_id, _equipment_name, _category_id, _kind, _attributes)
        returning id into _equipment_id;
        insert into public.order_item_equipment (company_id, order_item_id, equipment_id, quantity)
        values (_company_id, _item_id, _equipment_id, 1);
      end loop;
    elsif _mode = 'bulk' then
      insert into public.equipment (company_id, name, category_id, kind, attributes, quantity)
      values (_company_id, _equipment_name, _category_id, _kind, _attributes, _qty)
      returning id into _equipment_id;
      insert into public.order_item_equipment (company_id, order_item_id, equipment_id, quantity)
      values (_company_id, _item_id, _equipment_id, _qty);
    elsif _mode = 'existing' then
      select e.unit_ids into _units from public.equipment e where e.company_id = _company_id and e.id = (_item ->> 'equipment_id')::uuid for update;
      -- Pri kusoch s vlastnými číslami dostanú nové kusy ďalšie čísla, inak by sa počet nezvýšil.
      _units := case when cardinality(_units) > 0 then array(select generate_series(m.top + 1, m.top + _qty) from (select max(u) as top from unnest(_units) u) m) else '{}' end;
      update public.equipment set quantity = quantity + _qty, unit_ids = unit_ids || _units
      where company_id = _company_id and id = (_item ->> 'equipment_id')::uuid
      returning id into _equipment_id;
      if _equipment_id is null then
        raise exception 'Technika na doplnenie neexistuje' using errcode = 'no_data_found';
      end if;
      insert into public.order_item_equipment (company_id, order_item_id, equipment_id, quantity, unit_numbers)
      values (_company_id, _item_id, _equipment_id, _qty, _units);
    elsif _mode = 'link' then
      -- Technika už je v evidencii: len prepojenie (počet kusov sa nemení), prípadne s číslami kusov.
      select id into _equipment_id from public.equipment where company_id = _company_id and id = (_item ->> 'equipment_id')::uuid;
      if _equipment_id is null then
        raise exception 'Technika na prepojenie neexistuje' using errcode = 'no_data_found';
      end if;
      _units := coalesce((select array_agg(distinct value::integer order by value::integer) from jsonb_array_elements_text(coalesce(_item -> 'unit_numbers', '[]'::jsonb))), '{}');
      insert into public.order_item_equipment (company_id, order_item_id, equipment_id, quantity, unit_numbers)
      values (_company_id, _item_id, _equipment_id, _qty, _units);
    elsif _mode not in ('none', 'covered', 'shipping') then
      raise exception 'Neznámy režim položky: %', _mode using errcode = 'check_violation';
    end if;
  end loop;

  return _order_id;
end;
$$;

-- Náhrada či set sa dá dodatočne prepojiť s technikou rovnako ako položka, ktorá sa do techniky nepridala.
create or replace function public.link_order_item(_item_id uuid, _equipment_id uuid, _units integer[])
returns void language plpgsql security definer set search_path = '' as $$
declare
  _company uuid;
  _qty integer;
begin
  select i.company_id, i.quantity into _company, _qty from public.order_items i where i.id = _item_id;
  if _company is null or not public.can(_company, 'orders.edit') then
    raise exception 'Na prepojenie nemáte oprávnenie' using errcode = 'insufficient_privilege';
  end if;
  if not exists (select 1 from public.equipment e where e.id = _equipment_id and e.company_id = _company) then
    raise exception 'Technika na prepojenie neexistuje' using errcode = 'no_data_found';
  end if;
  _units := coalesce((select array_agg(distinct u order by u) from unnest(_units) u where u > 0), '{}');
  delete from public.order_item_equipment where order_item_id = _item_id and equipment_id = _equipment_id;
  insert into public.order_item_equipment (company_id, order_item_id, equipment_id, quantity, unit_numbers)
  values (_company, _item_id, _equipment_id, greatest(1, coalesce(nullif(cardinality(_units), 0), _qty)), _units);
  update public.order_items set mode = 'link' where id = _item_id and mode in ('none', 'covered');
end;
$$;

-- 3) Dobropisy k nákupu
create table if not exists public.order_credits (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  order_id uuid not null,
  credit_number text not null default '' check (char_length(credit_number) <= 80),
  credited_on date not null,
  amount numeric(12, 2) not null check (amount > 0),
  -- true = tovar sa vrátil dodávateľovi, false = ostal vo firme, null = doklad to neuvádza
  goods_returned boolean,
  -- za čo je dobropis: [{name, article_number, quantity, amount}]
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) <= 300 and pg_column_size(items) <= 200000),
  note text not null default '' check (char_length(note) <= 1000),
  created_at timestamptz not null default now(),
  foreign key (company_id, order_id) references public.orders (company_id, id) on delete cascade
);
create index if not exists order_credits_order_idx on public.order_credits (company_id, order_id);
-- Ten istý dobropis sa k nákupu nezapíše dvakrát.
create unique index if not exists order_credits_number_idx on public.order_credits (order_id, lower(credit_number)) where credit_number <> '';

alter table public.order_credits enable row level security;
drop policy if exists order_credits_select on public.order_credits;
drop policy if exists order_credits_insert on public.order_credits;
drop policy if exists order_credits_delete on public.order_credits;
create policy order_credits_select on public.order_credits for select to authenticated
  using (public.can(company_id, 'orders.view'));
create policy order_credits_insert on public.order_credits for insert to authenticated
  with check (public.can(company_id, 'orders.edit'));
create policy order_credits_delete on public.order_credits for delete to authenticated
  using (public.can(company_id, 'orders.edit'));
drop policy if exists mfa_required on public.order_credits;
create policy mfa_required on public.order_credits as restrictive for all to authenticated
  using ((select public.mfa_ok())) with check ((select public.mfa_ok()));

revoke all on public.order_credits from anon, authenticated;
grant select, insert, delete on public.order_credits to authenticated;

drop trigger if exists order_credits_audit on public.order_credits;
create trigger order_credits_audit after insert or delete on public.order_credits
  for each row execute function public.write_audit();

-- Dopravu, zľavu a dobropisy ukáže prehľad nákupov (view orders_overview) z migrácie 0231.

notify pgrst, 'reload schema';
