-- Kinly · Fiyat geçmişi, istek listesi, Siri/Kısayollar anahtarı, ürün fotoğrafları

-- ---------- Fiyat geçmişi ----------
create table public.price_records (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null default public.my_family_id() references public.families (id) on delete cascade,
  product_id uuid references public.pantry_products (id) on delete cascade,
  product_name text not null check (char_length(product_name) between 1 and 80),
  price numeric(12, 2) not null check (price > 0 and price <= 10000000),
  store text check (char_length(store) <= 60),
  recorded_on date not null default ((now() at time zone 'Europe/Istanbul')::date),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index price_records_product_idx on public.price_records (product_id, recorded_on desc);

-- ---------- İstek listesi (linkten) ----------
create table public.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null default public.my_family_id() references public.families (id) on delete cascade,
  url text check (char_length(url) <= 1000),
  title text not null check (char_length(title) between 1 and 160),
  image_url text check (char_length(image_url) <= 1000),
  price numeric(12, 2) check (price is null or price > 0),
  note text check (char_length(note) <= 200),
  bought boolean not null default false,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

do $$
declare t text;
begin
  foreach t in array array['price_records', 'wishlist_items'] loop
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

-- ---------- Siri / Kısayollar anahtarları ----------
-- Anahtarın kendisi saklanmaz, sadece SHA-256 özeti saklanır.
create table public.api_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  family_id uuid not null references public.families (id) on delete cascade,
  token_hash text not null unique,
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);
alter table public.api_tokens enable row level security;
create policy "anahtar: kendim okurum" on public.api_tokens for select to authenticated
  using (user_id = (select auth.uid()));
create policy "anahtar: kendim silerim" on public.api_tokens for delete to authenticated
  using (user_id = (select auth.uid()));
revoke all on public.api_tokens from anon;
grant select, delete on public.api_tokens to authenticated;

-- Yeni anahtar üretir (eski anahtarları siler), anahtarı BİR KEZ düz metin olarak döner.
create or replace function public.create_shortcut_token()
returns text language plpgsql security definer set search_path = '' as $$
declare
  fid uuid := public.my_family_id();
  token text;
begin
  if fid is null then raise exception 'Önce bir aileye katılmalısın.'; end if;
  token := 'kinly_' || replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
  delete from public.api_tokens where user_id = auth.uid();
  insert into public.api_tokens (user_id, family_id, token_hash)
  values (auth.uid(), fid, encode(sha256(convert_to(token, 'UTF8')), 'hex'));
  return token;
end $$;

-- Kısayoldan çağrılır (giriş yok): anahtarı doğrular, ailenin listesine ekler.
create or replace function public.shopping_add_by_token(p_token text, p_text text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  t record;
  v_name text := left(btrim(coalesce(p_text, '')), 80);
begin
  if p_token is null or length(p_token) < 20 or length(p_token) > 100 then
    raise exception 'Geçersiz anahtar.';
  end if;
  select id, family_id, user_id into t from public.api_tokens
    where token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex');
  if t.id is null then raise exception 'Geçersiz anahtar.'; end if;
  if v_name = '' then raise exception 'Boş ürün.'; end if;

  insert into public.shopping_items (family_id, name, created_by) values (t.family_id, v_name, t.user_id);
  update public.api_tokens set last_used_at = now() where id = t.id;
  return v_name;
end $$;

revoke execute on function public.create_shortcut_token(), public.shopping_add_by_token(text, text) from public, anon, authenticated;
grant execute on function public.create_shortcut_token() to authenticated;
grant execute on function public.shopping_add_by_token(text, text) to anon, authenticated;

-- ---------- Ürün fotoğrafları (Supabase Storage) ----------
-- Herkese açık okunur (sadece market ürünü fotoğrafları); her aile sadece kendi klasörüne yazar.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('urun-gorselleri', 'urun-gorselleri', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "urun gorseli: aile yukler" on storage.objects for insert to authenticated
  with check (bucket_id = 'urun-gorselleri' and (storage.foldername(name))[1] = (select public.my_family_id())::text);
create policy "urun gorseli: aile gunceller" on storage.objects for update to authenticated
  using (bucket_id = 'urun-gorselleri' and (storage.foldername(name))[1] = (select public.my_family_id())::text);
create policy "urun gorseli: aile siler" on storage.objects for delete to authenticated
  using (bucket_id = 'urun-gorselleri' and (storage.foldername(name))[1] = (select public.my_family_id())::text);
