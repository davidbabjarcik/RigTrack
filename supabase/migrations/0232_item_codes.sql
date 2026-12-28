-- RigTrack 14.17: čiarové kódy a RFID čipy, ktoré už na technike alebo case sú nalepené.
-- Kód patrí celej položke, jednému jej kusu (unit_number), alebo case. V jednej firme ho má len jedna vec.

create table if not exists public.item_codes (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  code text not null check (char_length(code) between 3 and 200 and code = upper(trim(code))),
  equipment_id uuid,
  unit_number integer check (unit_number > 0),
  case_id uuid,
  created_at timestamptz not null default now(),
  constraint item_codes_one_target check (num_nonnulls(equipment_id, case_id) = 1),
  constraint item_codes_unit_of_equipment check (unit_number is null or equipment_id is not null),
  constraint item_codes_code_key unique (company_id, code),
  foreign key (company_id, equipment_id) references public.equipment (company_id, id) on delete cascade,
  foreign key (company_id, case_id) references public.cases (company_id, id) on delete cascade
);
create index if not exists item_codes_equipment_idx on public.item_codes (company_id, equipment_id);
create index if not exists item_codes_case_idx on public.item_codes (company_id, case_id);

alter table public.item_codes enable row level security;
drop policy if exists item_codes_select on public.item_codes;
drop policy if exists item_codes_insert on public.item_codes;
drop policy if exists item_codes_delete on public.item_codes;
-- Kód techniky vidí a mení ten, kto vidí a mení techniku; kód case rovnako podľa práv na cases.
create policy item_codes_select on public.item_codes for select to authenticated
  using (public.can(company_id, case when case_id is null then 'equipment.view' else 'cases.view' end));
create policy item_codes_insert on public.item_codes for insert to authenticated
  with check (public.can(company_id, case when case_id is null then 'equipment.edit' else 'cases.edit' end));
create policy item_codes_delete on public.item_codes for delete to authenticated
  using (public.can(company_id, case when case_id is null then 'equipment.edit' else 'cases.edit' end));
drop policy if exists mfa_required on public.item_codes;
create policy mfa_required on public.item_codes as restrictive for all to authenticated
  using ((select public.mfa_ok())) with check ((select public.mfa_ok()));

revoke all on public.item_codes from anon, authenticated;
grant select, delete on public.item_codes to authenticated;
grant insert (company_id, code, equipment_id, unit_number, case_id) on public.item_codes to authenticated;

notify pgrst, 'reload schema';
