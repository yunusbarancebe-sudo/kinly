-- =====================================================================
-- Kinly · Faz 3 · Ortak alışveriş listesi
-- Supabase → SQL Editor → yeni sorgu → yapıştır → Run.
-- =====================================================================

create table public.shopping_items (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null default public.my_family_id()
    references public.families (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  quantity numeric(10, 2) check (quantity is null or quantity > 0),
  unit text check (unit is null or unit in ('adet', 'paket', 'kg', 'g', 'lt', 'ml')),
  category text not null default 'diger' check (char_length(category) <= 30),
  note text check (char_length(note) <= 200),
  product_id uuid references public.pantry_products (id) on delete set null,
  checked boolean not null default false,
  checked_by uuid references public.profiles (id) on delete set null,
  checked_at timestamptz,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index shopping_items_family_idx on public.shopping_items (family_id, checked, created_at);

alter table public.shopping_items enable row level security;

create policy "liste: aile okur" on public.shopping_items
  for select to authenticated using (family_id = (select public.my_family_id()));
create policy "liste: aile ekler" on public.shopping_items
  for insert to authenticated with check (family_id = (select public.my_family_id()));
create policy "liste: aile düzenler" on public.shopping_items
  for update to authenticated
  using (family_id = (select public.my_family_id()))
  with check (family_id = (select public.my_family_id()));
create policy "liste: aile siler" on public.shopping_items
  for delete to authenticated using (family_id = (select public.my_family_id()));

revoke all on public.shopping_items from anon;
grant select, insert, update, delete on public.shopping_items to authenticated;

-- Canlı güncelleme (eşin eklediği anında görünsün).
alter publication supabase_realtime add table public.shopping_items;

-- ---------- İşlemler ----------

-- Kilerdeki bir ürünü listeye ekler (zaten listede ve alınmamışsa tekrar eklemez).
create or replace function public.shopping_add_from_pantry(p_product uuid)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  fid uuid := public.my_family_id();
  p record;
  existing uuid;
  new_id uuid;
begin
  if fid is null then raise exception 'Önce bir aileye katılmalısın.'; end if;
  select id, name, unit, category into p
    from public.pantry_products where id = p_product and family_id = fid;
  if p.id is null then raise exception 'Ürün bulunamadı.'; end if;

  select id into existing from public.shopping_items
    where family_id = fid and product_id = p.id and not checked limit 1;
  if existing is not null then return existing; end if;

  insert into public.shopping_items (family_id, name, quantity, unit, category, product_id)
  values (fid, p.name, case when p.unit in ('g', 'ml') then null else 1 end,
          case when p.unit in ('g', 'ml') then null else p.unit end, p.category, p.id)
  returning id into new_id;
  return new_id;
end $$;

-- Azalan / biten (uyarı sınırı tanımlı) tüm ürünleri listeye ekler; eklenen sayısını döner.
create or replace function public.shopping_add_low_stock()
returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  fid uuid := public.my_family_id();
  added integer;
begin
  if fid is null then raise exception 'Önce bir aileye katılmalısın.'; end if;

  insert into public.shopping_items (family_id, name, quantity, unit, category, product_id)
  select fid, p.name,
         case when p.unit in ('g', 'ml') then null else 1 end,
         case when p.unit in ('g', 'ml') then null else p.unit end,
         p.category, p.id
  from public.pantry_products p
  left join lateral (
    select coalesce(sum(b.quantity), 0) as qty from public.pantry_batches b where b.product_id = p.id
  ) s on true
  where p.family_id = fid
    and p.min_quantity > 0
    and s.qty <= p.min_quantity
    and not exists (
      select 1 from public.shopping_items i
      where i.family_id = fid and i.product_id = p.id and not i.checked
    );
  get diagnostics added = row_count;
  return added;
end $$;

-- Alışverişi bitirir: işaretli ürünlerden kilerle bağlantılı olanları stoka ekler,
-- işaretli tüm ürünleri listeden siler. Kilere eklenen ürün sayısını döner.
create or replace function public.shopping_complete()
returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  fid uuid := public.my_family_id();
  it record;
  to_pantry integer := 0;
  qty numeric;
begin
  if fid is null then raise exception 'Önce bir aileye katılmalısın.'; end if;

  for it in
    select i.id, i.product_id, i.quantity, i.unit, p.unit as product_unit
    from public.shopping_items i
    left join public.pantry_products p on p.id = i.product_id and p.family_id = fid
    where i.family_id = fid and i.checked
    for update of i
  loop
    if it.product_id is not null and it.product_unit is not null then
      -- Birim aynıysa yazılan miktar, değilse ürünün birimiyle 1 (g/ml için 100).
      qty := case
        when it.quantity is not null and (it.unit is null or it.unit = it.product_unit) then it.quantity
        when it.product_unit in ('g', 'ml') then 100
        else 1
      end;
      perform public.pantry_add_stock(it.product_id, qty, null);
      to_pantry := to_pantry + 1;
    end if;
  end loop;

  delete from public.shopping_items where family_id = fid and checked;
  return to_pantry;
end $$;

revoke execute on function
  public.shopping_add_from_pantry(uuid),
  public.shopping_add_low_stock(),
  public.shopping_complete()
from public, anon;

grant execute on function
  public.shopping_add_from_pantry(uuid),
  public.shopping_add_low_stock(),
  public.shopping_complete()
to authenticated;
