-- Technika požičaná od inej firmy v cenovej ponuke. Dodávateľ je mimo sections, lebo tie vidí klient cez odkaz.
-- Kľúč = id riadku ceny, hodnota = { partnerId, supplier }.
alter table public.quotes add column if not exists hired jsonb not null default '{}'::jsonb;
alter table public.quotes drop constraint if exists quotes_hired_check;
alter table public.quotes add constraint quotes_hired_check check (jsonb_typeof(hired) = 'object' and char_length(hired::text) <= 50000);

notify pgrst, 'reload schema';
