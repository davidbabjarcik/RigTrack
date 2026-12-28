-- Upratanie techniky z nákupov: ktoré položky už niekto prešiel a potvrdil, koľko ich firma naozaj má.
create table if not exists public.equipment_reviews (
  equipment_id uuid primary key,
  company_id uuid not null,
  reviewed_at timestamptz not null default now(),
  reviewed_by uuid default auth.uid() references public.profiles (id) on delete set null,
  foreign key (company_id, equipment_id) references public.equipment (company_id, id) on delete cascade
);
create index if not exists equipment_reviews_company_idx on public.equipment_reviews (company_id, equipment_id);
create index if not exists equipment_reviews_by_idx on public.equipment_reviews (reviewed_by);

alter table public.equipment_reviews enable row level security;
drop policy if exists equipment_reviews_select on public.equipment_reviews;
drop policy if exists equipment_reviews_insert on public.equipment_reviews;
drop policy if exists equipment_reviews_delete on public.equipment_reviews;
create policy equipment_reviews_select on public.equipment_reviews for select to authenticated
  using (public.can(company_id, 'equipment.view'));
create policy equipment_reviews_insert on public.equipment_reviews for insert to authenticated
  with check (public.can(company_id, 'equipment.edit'));
create policy equipment_reviews_delete on public.equipment_reviews for delete to authenticated
  using (public.can(company_id, 'equipment.edit'));
drop policy if exists mfa_required on public.equipment_reviews;
create policy mfa_required on public.equipment_reviews as restrictive for all to authenticated
  using ((select public.mfa_ok())) with check ((select public.mfa_ok()));

revoke all on public.equipment_reviews from anon, authenticated;
grant select, delete on public.equipment_reviews to authenticated;
-- Kto a kedy, určí databáza.
grant insert (company_id, equipment_id) on public.equipment_reviews to authenticated;

notify pgrst, 'reload schema';
