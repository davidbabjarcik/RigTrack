-- RigTrack 14.16: nákup alebo jeho položka, ktorá nebola pre nás – označí sa aj dodatočne.
-- Technika z takého nákupu odíde z evidencie (do koša, alebo sa zníži jej počet) a dá sa vrátiť späť.

-- 1) Pre koho to bolo (aj firma z adresára) a kto nákup neskôr upravil
alter table public.orders add column if not exists for_partner_id uuid;
alter table public.orders add column if not exists edited_at timestamptz;
alter table public.orders add column if not exists edited_by_name text not null default '';
alter table public.order_items add column if not exists for_us boolean not null default true;
alter table public.order_items add column if not exists for_whom text not null default '';
alter table public.order_items add column if not exists for_partner_id uuid;
alter table public.order_items add column if not exists edited_at timestamptz;
alter table public.order_items add column if not exists edited_by_name text not null default '';
alter table public.order_items drop constraint if exists order_items_for_whom_check;
alter table public.order_items add constraint order_items_for_whom_check check (char_length(for_whom) <= 120);

alter table public.orders drop constraint if exists orders_for_partner_fkey;
alter table public.orders add constraint orders_for_partner_fkey
  foreign key (company_id, for_partner_id) references public.partners (company_id, id) on delete set null (for_partner_id);
alter table public.order_items drop constraint if exists order_items_for_partner_fkey;
alter table public.order_items add constraint order_items_for_partner_fkey
  foreign key (company_id, for_partner_id) references public.partners (company_id, id) on delete set null (for_partner_id);
create index if not exists orders_for_partner_idx on public.orders (company_id, for_partner_id);
create index if not exists order_items_for_partner_idx on public.order_items (company_id, for_partner_id);
grant update (for_partner_id) on public.orders to authenticated;

-- Koľko kusov nákupu už nie je v technike: null = všetky sú, 0 = celá položka išla do koša, viac = o toľko sa znížil počet.
alter table public.order_item_equipment add column if not exists taken_out integer;
alter table public.order_item_equipment drop constraint if exists order_item_equipment_taken_out_check;
alter table public.order_item_equipment add constraint order_item_equipment_taken_out_check check (taken_out >= 0);

-- 2) Kto a kedy zmenil údaje nákupu. Zmazanie človeka či kontaktu (reťazová zmena) úpravou nie je
--    a ani to, čo aplikácia doplní hneď po zapísaní.
create or replace function public.stamp_order_edit()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if pg_trigger_depth() = 1 and old.created_at < now() - interval '1 minute'
    and (new.supplier, new.order_number, new.ordered_at, new.note, new.ordered_by, new.for_us, new.for_whom, new.for_partner_id, new.add_to_stock, new.has_invoice)
      is distinct from (old.supplier, old.order_number, old.ordered_at, old.note, old.ordered_by, old.for_us, old.for_whom, old.for_partner_id, old.add_to_stock, old.has_invoice)
  then
    new.edited_at := now();
    new.edited_by_name := public.actor_name();
  end if;
  return new;
end;
$$;
revoke all on function public.stamp_order_edit() from public, anon, authenticated;
drop trigger if exists orders_stamp_edit on public.orders;
create trigger orders_stamp_edit before update on public.orders for each row execute function public.stamp_order_edit();

-- Položka nákupu nemá vlastnú históriu; označenie, že nebola pre nás (alebo predsa bola), sa zapíše.
drop trigger if exists order_items_audit on public.order_items;
create trigger order_items_audit after update of for_us on public.order_items
  for each row execute function public.write_audit();

-- 3) Nákup (_item_id je null) alebo jedna položka: pre nás, alebo pre niekoho iného.
--    Vráti počet záznamov techniky, ktoré sa tým odobrali alebo vrátili.
create or replace function public.set_purchase_for_us(
  _order_id uuid, _item_id uuid, _for_us boolean, _for_whom text, _partner_id uuid, _change_stock boolean
) returns integer language plpgsql security definer set search_path = '' as $$
declare
  _company uuid;
  _order_for_us boolean;
  _link record;
  _units integer[];
  _changed integer := 0;
begin
  select o.company_id, o.for_us into _company, _order_for_us from public.orders o where o.id = _order_id for update;
  if _company is null or not public.can(_company, 'orders.edit') then
    raise exception 'Na zmenu nákupu nemáte oprávnenie' using errcode = 'insufficient_privilege';
  end if;
  if _change_stock and not (public.can(_company, 'equipment.edit') and public.can(_company, 'equipment.delete')) then
    raise exception 'Na zmenu techniky nemáte oprávnenie' using errcode = 'insufficient_privilege';
  end if;

  if _for_us then
    _for_whom := '';
    _partner_id := null;
  end if;
  if _item_id is null then
    update public.orders set for_us = _for_us, for_whom = trim(coalesce(_for_whom, '')), for_partner_id = _partner_id where id = _order_id;
  elsif not _order_for_us then
    raise exception 'Celý nákup nie je pre nás' using errcode = 'check_violation';
  else
    update public.order_items set
      for_us = _for_us, for_whom = trim(coalesce(_for_whom, '')), for_partner_id = _partner_id,
      edited_at = now(), edited_by_name = public.actor_name()
    where id = _item_id and order_id = _order_id;
    if not found then
      raise exception 'Položka nákupu neexistuje' using errcode = 'no_data_found';
    end if;
  end if;
  if not _change_stock then
    return 0;
  end if;

  -- Prepojenie s technikou, ktorú firma mala už predtým (link), sa skladu nedotýka.
  -- Položky, ktoré neboli pre nás samy osebe, sa so zmenou celého nákupu nemenia.
  for _link in
    select l.order_item_id, l.equipment_id, l.quantity, l.unit_numbers, l.taken_out, e.quantity as stock, e.unit_ids, e.deleted_at
    from public.order_item_equipment l
    join public.order_items i on i.id = l.order_item_id
    join public.equipment e on e.id = l.equipment_id
    where i.order_id = _order_id and i.mode in ('separate', 'bulk', 'existing')
      and (i.id = _item_id or (_item_id is null and i.for_us))
      and (l.taken_out is null) = (not _for_us)
    for update of e
  loop
    _units := _link.unit_numbers;
    if _for_us then
      if _link.taken_out = 0 then
        update public.equipment set deleted_at = null, deleted_by_name = '' where id = _link.equipment_id;
      else
        -- Kusy s vlastnými číslami dostanú späť svoje čísla; ak ich medzitým má iný kus, ďalšie voľné.
        if cardinality(_units) <> _link.taken_out or _units && _link.unit_ids then
          _units := array(select generate_series(m.top + 1, m.top + _link.taken_out) from (select coalesce(max(u), 0) as top from unnest(_link.unit_ids) u) m);
        end if;
        update public.equipment set
          quantity = quantity + _link.taken_out,
          unit_ids = case when cardinality(unit_ids) > 0 then unit_ids || _units else unit_ids end
        where id = _link.equipment_id;
      end if;
      update public.order_item_equipment set taken_out = null
      where order_item_id = _link.order_item_id and equipment_id = _link.equipment_id;
    elsif _link.deleted_at is not null then
      continue;
    elsif _link.stock <= _link.quantity then
      update public.equipment set deleted_at = now(), deleted_by_name = public.actor_name() where id = _link.equipment_id;
      update public.order_item_equipment set taken_out = 0
      where order_item_id = _link.order_item_id and equipment_id = _link.equipment_id;
    else
      -- Odídu kusy, ktoré prišli s týmto nákupom; ak ich čísla nepoznáme, tie s najvyšším číslom.
      if cardinality(_link.unit_ids) > 0 then
        _units := array(select u from unnest(_link.unit_ids) u order by (u = any (_link.unit_numbers)) desc, u desc limit _link.quantity);
      end if;
      update public.equipment set
        quantity = quantity - _link.quantity,
        unit_ids = array(select u from unnest(unit_ids) u where u <> all (_units))
      where id = _link.equipment_id;
      update public.order_item_equipment set taken_out = _link.quantity, unit_numbers = _units
      where order_item_id = _link.order_item_id and equipment_id = _link.equipment_id;
    end if;
    _changed := _changed + 1;
  end loop;
  return _changed;
end;
$$;
revoke all on function public.set_purchase_for_us(uuid, uuid, boolean, text, uuid, boolean) from public, anon;
grant execute on function public.set_purchase_for_us(uuid, uuid, boolean, text, uuid, boolean) to authenticated;

-- 4) Technika, ktorá z nákupu odišla, ho už nemá v histórii nákupov.
create or replace view public.equipment_purchases with (security_invoker = true) as
select
  l.company_id, l.equipment_id, l.order_item_id, l.quantity,
  i.name as item_name, i.unit_price,
  o.id as order_id, o.supplier, o.order_number, o.ordered_at, o.currency,
  i.article_number,
  o.source, o.seller,
  l.unit_numbers, o.has_invoice
from public.order_item_equipment l
join public.order_items i on i.id = l.order_item_id
join public.orders o on o.id = i.order_id
where l.taken_out is null;

-- 5) Prehľad nákupov: presná suma z dokladu, doprava, zľava, dobropisy (0230) a čo z nákupu nebolo pre nás
--    (nové stĺpce vždy na koniec)
create or replace view public.orders_overview with (security_invoker = true) as
select
  o.id, o.company_id, o.supplier, o.order_number, o.ordered_at, o.currency, o.note,
  count(i.id)::integer as item_count,
  coalesce(o.document_total, sum(i.quantity * i.unit_price), 0)::numeric(14, 2) as total,
  o.source, o.seller, o.photo_path,
  o.created_at, o.ordered_by, o.for_us, o.for_whom, o.add_to_stock, o.has_invoice,
  coalesce(sum(i.quantity * i.unit_price) filter (where i.mode = 'shipping'), 0)::numeric(14, 2) as shipping,
  o.discount,
  coalesce((
    select sum(c.amount) from public.order_credits c where c.company_id = o.company_id and c.order_id = o.id
  ), 0)::numeric(14, 2) as credited,
  o.for_partner_id, o.edited_at, o.edited_by_name,
  coalesce((
    select jsonb_agg(jsonb_build_object('whom', n.for_whom, 'partner_id', n.for_partner_id, 'amount', n.amount) order by n.for_whom)
    from (
      select x.for_whom, x.for_partner_id, sum(x.quantity * x.unit_price)::numeric(14, 2) as amount
      from public.order_items x where x.order_id = o.id and not x.for_us group by x.for_whom, x.for_partner_id
    ) n
  ), '[]'::jsonb) as others
from public.orders o
left join public.order_items i on i.order_id = o.id
group by o.id;

notify pgrst, 'reload schema';
