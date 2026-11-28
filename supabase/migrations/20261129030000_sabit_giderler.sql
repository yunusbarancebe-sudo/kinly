-- Kinly · Faz 4 · Sabit giderler, abonelikler ve düzenli gelirler (maaş)
create table public.recurring_items (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null default public.my_family_id() references public.families (id) on delete cascade,
  kind text not null default 'expense' check (kind in ('income', 'expense')),
  name text not null check (char_length(name) between 1 and 60),
  amount numeric(12, 2) not null check (amount > 0 and amount <= 100000000),
  category text not null default 'fatura' check (char_length(category) <= 30),
  day_of_month smallint not null check (day_of_month between 1 and 31),
  is_subscription boolean not null default false,
  active boolean not null default true,
  note text check (char_length(note) <= 200),
  created_at timestamptz not null default now()
);
create index recurring_items_family_idx on public.recurring_items (family_id);

alter table public.transactions
  add column recurring_id uuid references public.recurring_items (id) on delete set null;
create index transactions_recurring_idx on public.transactions (recurring_id, occurred_on);

alter table public.recurring_items enable row level security;
create policy "sabit: aile okur" on public.recurring_items for select to authenticated
  using (family_id = (select public.my_family_id()));
create policy "sabit: aile ekler" on public.recurring_items for insert to authenticated
  with check (family_id = (select public.my_family_id()));
create policy "sabit: aile düzenler" on public.recurring_items for update to authenticated
  using (family_id = (select public.my_family_id())) with check (family_id = (select public.my_family_id()));
create policy "sabit: aile siler" on public.recurring_items for delete to authenticated
  using (family_id = (select public.my_family_id()));
revoke all on public.recurring_items from anon;
grant select, insert, update, delete on public.recurring_items to authenticated;
