-- Kinly · Faz 4 · Birikim hedefleri, kredi kartları + taksitler, garanti takibi

-- ---------- Birikim hedefleri ----------
create table public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null default public.my_family_id() references public.families (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  emoji text not null default '🎯' check (char_length(emoji) <= 8),
  target_amount numeric(12, 2) not null check (target_amount > 0 and target_amount <= 1000000000),
  target_date date,
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.savings_contributions (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null default public.my_family_id() references public.families (id) on delete cascade,
  goal_id uuid not null references public.savings_goals (id) on delete cascade,
  amount numeric(12, 2) not null check (amount <> 0 and abs(amount) <= 1000000000),
  contributed_on date not null default ((now() at time zone 'Europe/Istanbul')::date),
  note text check (char_length(note) <= 100),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index savings_contributions_goal_idx on public.savings_contributions (goal_id);

-- ---------- Kredi kartları (kart numarası TUTULMAZ, sadece ad ve günler) ----------
create table public.credit_cards (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null default public.my_family_id() references public.families (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  statement_day smallint check (statement_day between 1 and 31),
  due_day smallint check (due_day between 1 and 31),
  card_limit numeric(12, 2) check (card_limit is null or card_limit > 0),
  created_at timestamptz not null default now()
);

-- ---------- Taksitler ----------
create table public.installments (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null default public.my_family_id() references public.families (id) on delete cascade,
  card_id uuid references public.credit_cards (id) on delete set null,
  name text not null check (char_length(name) between 1 and 60),
  total_amount numeric(12, 2) not null check (total_amount > 0 and total_amount <= 1000000000),
  installment_count smallint not null check (installment_count between 1 and 120),
  first_month date not null, -- ilk taksitin ayı (ayın 1'i)
  category text not null default 'diger' check (char_length(category) <= 30),
  created_at timestamptz not null default now()
);

-- ---------- Garantiler ----------
create table public.warranties (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null default public.my_family_id() references public.families (id) on delete cascade,
  product_name text not null check (char_length(product_name) between 1 and 80),
  brand text check (char_length(brand) <= 60),
  store text check (char_length(store) <= 60),
  purchase_date date not null,
  warranty_months smallint not null default 24 check (warranty_months between 1 and 240),
  price numeric(12, 2) check (price is null or price > 0),
  serial_no text check (char_length(serial_no) <= 60),
  note text check (char_length(note) <= 200),
  created_at timestamptz not null default now()
);

-- ---------- RLS + izinler (hepsi için aynı kalıp) ----------
do $$
declare t text;
begin
  foreach t in array array['savings_goals', 'savings_contributions', 'credit_cards', 'installments', 'warranties'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "aile okur" on public.%I for select to authenticated using (family_id = (select public.my_family_id()))', t);
    execute format('create policy "aile ekler" on public.%I for insert to authenticated with check (family_id = (select public.my_family_id()))', t);
    execute format('create policy "aile düzenler" on public.%I for update to authenticated using (family_id = (select public.my_family_id())) with check (family_id = (select public.my_family_id()))', t);
    execute format('create policy "aile siler" on public.%I for delete to authenticated using (family_id = (select public.my_family_id()))', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create index if not exists %I on public.%I (family_id)', t || '_family_idx', t);
  end loop;
end $$;

-- Katkı eklerken hedefin aynı aileye ait olduğunu garanti et.
create or replace function public.check_contribution_goal()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.savings_goals g where g.id = new.goal_id and g.family_id = new.family_id) then
    raise exception 'Hedef bulunamadı.';
  end if;
  return new;
end $$;
create trigger savings_contributions_check before insert or update on public.savings_contributions
  for each row execute function public.check_contribution_goal();
revoke execute on function public.check_contribution_goal() from public, anon, authenticated;
