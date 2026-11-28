-- =====================================================================
-- Kinly · Faz 2 · Kiler
-- Ürünler (aile kataloğu), stok partileri (her biri kendi SKT'si ile),
-- stok hareketleri (alım / tüketim / israf; israf raporu için).
-- Supabase → SQL Editor → yeni sorgu → yapıştır → Run.
-- =====================================================================

-- ---------- Ürünler ----------
create table public.pantry_products (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null default public.my_family_id()
    references public.families (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  brand text check (char_length(brand) <= 60),
  barcode text check (char_length(barcode) <= 32),
  category text not null default 'diger' check (char_length(category) <= 30),
  unit text not null default 'adet' check (unit in ('adet', 'paket', 'kg', 'g', 'lt', 'ml')),
  min_quantity numeric(10, 2) not null default 0 check (min_quantity >= 0),
  is_medicine boolean not null default false,
  image_url text check (char_length(image_url) <= 500),
  note text check (char_length(note) <= 300),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (family_id, barcode)
);

create index pantry_products_family_idx on public.pantry_products (family_id);

-- ---------- Stok partileri ----------
create table public.pantry_batches (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  product_id uuid not null references public.pantry_products (id) on delete cascade,
  quantity numeric(10, 2) not null check (quantity > 0),
  expires_on date,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index pantry_batches_product_idx on public.pantry_batches (product_id);
create index pantry_batches_family_expiry_idx on public.pantry_batches (family_id, expires_on);

-- ---------- Stok hareketleri ----------
create table public.pantry_movements (
  id bigint generated always as identity primary key,
  family_id uuid not null references public.families (id) on delete cascade,
  product_id uuid references public.pantry_products (id) on delete set null,
  product_name text not null,
  delta numeric(10, 2) not null,
  reason text not null check (reason in ('purchase', 'consume', 'waste', 'adjust')),
  expires_on date,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index pantry_movements_family_idx on public.pantry_movements (family_id, created_at desc);

-- ---------- RLS ----------
alter table public.pantry_products enable row level security;
alter table public.pantry_batches enable row level security;
alter table public.pantry_movements enable row level security;

create policy "kiler ürün: aile okur" on public.pantry_products
  for select to authenticated using (family_id = (select public.my_family_id()));
create policy "kiler ürün: aile ekler" on public.pantry_products
  for insert to authenticated with check (family_id = (select public.my_family_id()));
create policy "kiler ürün: aile düzenler" on public.pantry_products
  for update to authenticated
  using (family_id = (select public.my_family_id()))
  with check (family_id = (select public.my_family_id()));
create policy "kiler ürün: aile siler" on public.pantry_products
  for delete to authenticated using (family_id = (select public.my_family_id()));

create policy "kiler parti: aile okur" on public.pantry_batches
  for select to authenticated using (family_id = (select public.my_family_id()));

create policy "kiler hareket: aile okur" on public.pantry_movements
  for select to authenticated using (family_id = (select public.my_family_id()));

-- ---------- İzinler ----------
revoke all on public.pantry_products, public.pantry_batches, public.pantry_movements from anon;
grant select, insert, update, delete on public.pantry_products to authenticated;
grant select on public.pantry_batches, public.pantry_movements to authenticated;

-- updated_at otomatik
create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger pantry_products_touch before update on public.pantry_products
  for each row execute function public.touch_updated_at();

-- ---------- Liste görünümü: ürün + toplam miktar + en yakın SKT ----------
create view public.pantry_overview
with (security_invoker = true) as
select
  p.id, p.family_id, p.name, p.brand, p.barcode, p.category, p.unit,
  p.min_quantity, p.is_medicine, p.image_url, p.note, p.created_at, p.updated_at,
  coalesce(sum(b.quantity), 0)::numeric(10, 2) as quantity,
  min(b.expires_on) as next_expiry
from public.pantry_products p
left join public.pantry_batches b on b.product_id = p.id
group by p.id;

revoke all on public.pantry_overview from anon;
grant select on public.pantry_overview to authenticated;

-- ---------- İşlemler ----------

-- Stok ekler (yeni parti). Miktar > 0, SKT isteğe bağlı.
create or replace function public.pantry_add_stock(
  p_product uuid, p_quantity numeric, p_expires_on date default null
)
returns numeric
language plpgsql security definer set search_path = ''
as $$
declare
  fid uuid := public.my_family_id();
  v_name text;
  total numeric;
begin
  if fid is null then raise exception 'Önce bir aileye katılmalısın.'; end if;
  if p_quantity is null or p_quantity <= 0 or p_quantity > 100000 then
    raise exception 'Miktar sıfırdan büyük olmalı.';
  end if;

  select name into v_name from public.pantry_products where id = p_product and family_id = fid;
  if v_name is null then raise exception 'Ürün bulunamadı.'; end if;

  insert into public.pantry_batches (family_id, product_id, quantity, expires_on)
  values (fid, p_product, round(p_quantity, 2), p_expires_on);

  insert into public.pantry_movements (family_id, product_id, product_name, delta, reason, expires_on)
  values (fid, p_product, v_name, round(p_quantity, 2), 'purchase', p_expires_on);

  select coalesce(sum(quantity), 0) into total from public.pantry_batches where product_id = p_product;
  return total;
end $$;

-- Stok düşer: önce SKT'si en yakın parti kullanılır. Eldekinden fazlası istenirse eldeki kadar düşer.
-- p_reason: 'consume' (kullandım) | 'waste' (attım / bozuldu) | 'adjust' (düzeltme)
create or replace function public.pantry_remove_stock(
  p_product uuid, p_quantity numeric, p_reason text default 'consume'
)
returns numeric
language plpgsql security definer set search_path = ''
as $$
declare
  fid uuid := public.my_family_id();
  v_name text;
  remaining numeric := round(p_quantity, 2);
  b record;
  take numeric;
  total numeric;
begin
  if fid is null then raise exception 'Önce bir aileye katılmalısın.'; end if;
  if p_reason not in ('consume', 'waste', 'adjust') then raise exception 'Geçersiz işlem.'; end if;
  if remaining is null or remaining <= 0 then raise exception 'Miktar sıfırdan büyük olmalı.'; end if;

  select name into v_name from public.pantry_products where id = p_product and family_id = fid;
  if v_name is null then raise exception 'Ürün bulunamadı.'; end if;

  for b in
    select id, quantity, expires_on from public.pantry_batches
    where product_id = p_product
    order by expires_on asc nulls last, created_at asc
    for update
  loop
    exit when remaining <= 0;
    take := least(b.quantity, remaining);
    if take = b.quantity then
      delete from public.pantry_batches where id = b.id;
    else
      update public.pantry_batches set quantity = quantity - take where id = b.id;
    end if;
    insert into public.pantry_movements (family_id, product_id, product_name, delta, reason, expires_on)
    values (fid, p_product, v_name, -take, p_reason, b.expires_on);
    remaining := remaining - take;
  end loop;

  select coalesce(sum(quantity), 0) into total from public.pantry_batches where product_id = p_product;
  return total;
end $$;

-- Tek bir partiyi tamamen kaldırır (ör. SKT'si geçmiş paketi atınca).
create or replace function public.pantry_remove_batch(p_batch uuid, p_reason text default 'waste')
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  fid uuid := public.my_family_id();
  b record;
begin
  if p_reason not in ('consume', 'waste', 'adjust') then raise exception 'Geçersiz işlem.'; end if;
  select pb.id, pb.product_id, pb.quantity, pb.expires_on, pp.name
    into b
    from public.pantry_batches pb join public.pantry_products pp on pp.id = pb.product_id
    where pb.id = p_batch and pb.family_id = fid;
  if b.id is null then raise exception 'Kayıt bulunamadı.'; end if;

  delete from public.pantry_batches where id = b.id;
  insert into public.pantry_movements (family_id, product_id, product_name, delta, reason, expires_on)
  values (fid, b.product_id, b.name, -b.quantity, p_reason, b.expires_on);
end $$;

revoke execute on function
  public.touch_updated_at(),
  public.pantry_add_stock(uuid, numeric, date),
  public.pantry_remove_stock(uuid, numeric, text),
  public.pantry_remove_batch(uuid, text)
from public, anon, authenticated;

grant execute on function
  public.pantry_add_stock(uuid, numeric, date),
  public.pantry_remove_stock(uuid, numeric, text),
  public.pantry_remove_batch(uuid, text)
to authenticated;
