-- 0213: Pravidlá ukladania case do vozidla: nič navrch (no_stack), len na podlahu (floor_only),
-- neotáčať (no_rotate – ostane, ako je zapísaný, napr. kolieskami k dverám). Plán nakladania ich dodrží.
-- Oprávnenia sa nemenia (RLS cases).

alter table public.cases add column if not exists load_rules text[] not null default '{}'
  constraint cases_load_rules_check check (load_rules <@ array['no_stack', 'floor_only', 'no_rotate']::text[] and cardinality(load_rules) <= 3);

grant update (load_rules) on public.cases to authenticated;
