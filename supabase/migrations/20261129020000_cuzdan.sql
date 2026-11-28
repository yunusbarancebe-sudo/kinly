-- =====================================================================
-- Kinly · Faz 4 · Cüzdan: gelir/gider kayıtları ve bütçe limitleri
-- Supabase → SQL Editor → yeni sorgu → yapıştır → Run.
-- =====================================================================

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null default public.my_family_id()
    references public.families (id) on delete cascade,
  kind text not null check (kind in ('income', 'expense')),
  amount numeric(12, 2) not null check (amount > 0 and amount <= 100000000),
  category text not null default 'diger' check (char_length(category) <= 30),
  occurred_on date not null default ((now() at time zone 'Europe/Istanbul')::date),
  payment_method text check (payment_method is null or payment_method in ('nakit', 'kart', 'havale')),
  note text check (char_length(note) <= 200),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index transactions_family_date_idx on public.transactions (family_id, occurred_on desc);

-- Aylık limitler. category = 'toplam' tüm giderler için genel limittir.
create table public.budgets (
  family_id uuid not null default public.my_family_id()
    references public.families (id) on delete cascade,
  category text not null check (char_length(category) <= 30),
  monthly_limit numeric(12, 2) not null check (monthly_limit > 0 and monthly_limit <= 100000000),
  updated_at timestamptz not null default now(),
  primary key (family_id, category)
);

alter table public.transactions enable row level security;
alter table public.budgets enable row level security;

create policy "işlem: aile okur" on public.transactions
  for select to authenticated using (family_id = (select public.my_family_id()));
create policy "işlem: aile ekler" on public.transactions
  for insert to authenticated with check (family_id = (select public.my_family_id()));
create policy "işlem: aile düzenler" on public.transactions
  for update to authenticated
  using (family_id = (select public.my_family_id()))
  with check (family_id = (select public.my_family_id()));
create policy "işlem: aile siler" on public.transactions
  for delete to authenticated using (family_id = (select public.my_family_id()));

create policy "bütçe: aile okur" on public.budgets
  for select to authenticated using (family_id = (select public.my_family_id()));
create policy "bütçe: aile ekler" on public.budgets
  for insert to authenticated with check (family_id = (select public.my_family_id()));
create policy "bütçe: aile düzenler" on public.budgets
  for update to authenticated
  using (family_id = (select public.my_family_id()))
  with check (family_id = (select public.my_family_id()));
create policy "bütçe: aile siler" on public.budgets
  for delete to authenticated using (family_id = (select public.my_family_id()));

revoke all on public.transactions, public.budgets from anon;
grant select, insert, update, delete on public.transactions, public.budgets to authenticated;
