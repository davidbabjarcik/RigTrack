-- RigTrack 14.12: zľavy za dlhší prenájom.
-- Zľava v percentách sa uloží k výpožičke, takže neskoršia zmena stupňov vo firme staré doklady nemení.
-- Stupne „od X dní −Y %“ sú v company_prefs (prefs.rentalDiscounts), tam ich mení len ten, kto spravuje zoznamy.

alter table public.loans add column if not exists discount_pct numeric(5,2) not null default 0;
alter table public.loans drop constraint if exists loans_discount_pct_check;
alter table public.loans add constraint loans_discount_pct_check check (discount_pct >= 0 and discount_pct <= 100);

grant update (discount_pct) on public.loans to authenticated;

create or replace function public.create_priced_loan(_company_id uuid, _loan jsonb, _items jsonb)
returns uuid language plpgsql set search_path = '' as $$
declare
  _loan_id uuid;
begin
  _loan_id := public.create_loan(_company_id, _loan, _items);

  update public.loans
  set
    borrower_ico = coalesce(trim(_loan ->> 'borrower_ico'), ''),
    borrower_address = coalesce(trim(_loan ->> 'borrower_address'), ''),
    billed_days = (_loan ->> 'billed_days')::integer,
    price = (_loan ->> 'price')::numeric,
    deposit = (_loan ->> 'deposit')::numeric,
    discount_pct = coalesce((_loan ->> 'discount_pct')::numeric, 0)
  where id = _loan_id;

  update public.loan_items li
  set unit_price = (i.value ->> 'unit_price')::numeric
  from jsonb_array_elements(_items) i
  where li.loan_id = _loan_id and li.equipment_id = (i.value ->> 'equipment_id')::uuid;

  return _loan_id;
end;
$$;

create or replace function public.update_loan(_loan_id uuid, _loan jsonb, _items jsonb)
returns void language plpgsql set search_path = '' as $$
declare
  _company_id uuid;
begin
  update public.loans
  set
    borrower = trim(_loan ->> 'borrower'),
    contact = coalesce(trim(_loan ->> 'contact'), ''),
    starts_on = (_loan ->> 'starts_on')::date,
    ends_on = (_loan ->> 'ends_on')::date,
    note = coalesce(trim(_loan ->> 'note'), ''),
    borrower_ico = coalesce(trim(_loan ->> 'borrower_ico'), ''),
    borrower_address = coalesce(trim(_loan ->> 'borrower_address'), ''),
    billed_days = (_loan ->> 'billed_days')::integer,
    price = (_loan ->> 'price')::numeric,
    deposit = (_loan ->> 'deposit')::numeric,
    -- Staršia verzia appky zľavu neposiela: uloženú vtedy nemeníme.
    discount_pct = case when _loan ? 'discount_pct' then coalesce((_loan ->> 'discount_pct')::numeric, 0) else discount_pct end
  where id = _loan_id and status = 'reserved'
  returning company_id into _company_id;
  if not found then
    raise exception 'Upraviť sa dá len rezervácia, ktorá ešte nebola vydaná' using errcode = 'check_violation';
  end if;

  delete from public.loan_items where loan_id = _loan_id;
  perform public.add_loan_items(_company_id, _loan_id, _items);
end;
$$;

notify pgrst, 'reload schema';
