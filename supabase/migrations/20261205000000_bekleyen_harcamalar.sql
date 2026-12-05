-- Bekleyen harcamalar: banka bildiriminden (Kısayollar ile) ya da Siri'den gelen,
-- henüz Cüzdan'a işlenmemiş harcamalar. Kullanıcı uygulamada kategori seçip onaylar.

create table if not exists public.pending_expenses (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null default public.my_family_id() references public.families (id) on delete cascade,
  amount numeric(12, 2) not null check (amount > 0),
  merchant text not null default '',
  occurred_on date not null,
  category text,
  source text not null default 'kisayol',
  raw_text text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists pending_expenses_family_idx on public.pending_expenses (family_id, created_at desc);

alter table public.pending_expenses enable row level security;

create policy "bekleyen: aile okur" on public.pending_expenses for select to authenticated
  using (family_id = (select public.my_family_id()));
create policy "bekleyen: aile siler" on public.pending_expenses for delete to authenticated
  using (family_id = (select public.my_family_id()));

grant select, delete on public.pending_expenses to authenticated;

-- Kısayol anahtarıyla (giriş yapmadan) bekleyen harcama ekler.
-- Aynı tutar + yer + gün zaten bekliyorsa tekrar eklemez (iki kez dokunmaya karşı).
create or replace function public.pending_add_by_token(
  p_token text,
  p_amount numeric,
  p_merchant text,
  p_occurred_on date,
  p_category text,
  p_source text,
  p_raw text
)
returns text language plpgsql security definer set search_path = '' as $$
declare
  t record;
  v_merchant text := left(btrim(coalesce(p_merchant, '')), 80);
begin
  if p_token is null or length(p_token) < 20 or length(p_token) > 100 then
    raise exception 'Geçersiz anahtar.';
  end if;
  select id, family_id, user_id into t from public.api_tokens
    where token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex');
  if t.id is null then raise exception 'Geçersiz anahtar.'; end if;
  if p_amount is null or p_amount <= 0 or p_amount > 100000000 then raise exception 'Geçersiz tutar.'; end if;

  if exists (
    select 1 from public.pending_expenses
    where family_id = t.family_id and amount = p_amount and merchant = v_merchant
      and occurred_on = coalesce(p_occurred_on, (now() at time zone 'Europe/Istanbul')::date)
  ) then
    return 'zaten';
  end if;

  insert into public.pending_expenses (family_id, amount, merchant, occurred_on, category, source, raw_text, created_by)
  values (
    t.family_id, round(p_amount, 2), v_merchant, coalesce(p_occurred_on, (now() at time zone 'Europe/Istanbul')::date),
    left(p_category, 40), left(coalesce(p_source, 'kisayol'), 20), left(p_raw, 1000), t.user_id
  );
  update public.api_tokens set last_used_at = now() where id = t.id;
  return 'eklendi';
end $$;

revoke execute on function public.pending_add_by_token(text, numeric, text, date, text, text, text) from public, anon, authenticated;
grant execute on function public.pending_add_by_token(text, numeric, text, date, text, text, text) to anon, authenticated;

-- Onay: bekleyen harcamayı Cüzdan'a işler ve bekleyenlerden siler.
create or replace function public.pending_confirm(p_id uuid, p_category text, p_note text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  p record;
  v_id uuid;
begin
  select * into p from public.pending_expenses
    where id = p_id and family_id = public.my_family_id();
  if p.id is null then raise exception 'Bulunamadı.'; end if;

  insert into public.transactions (family_id, kind, amount, category, occurred_on, payment_method, note, created_by)
  values (p.family_id, 'expense', p.amount, coalesce(nullif(p_category, ''), 'diger'), p.occurred_on, 'kart',
          nullif(left(btrim(coalesce(p_note, p.merchant)), 200), ''), auth.uid())
  returning id into v_id;

  delete from public.pending_expenses where id = p.id;
  return v_id;
end $$;

revoke execute on function public.pending_confirm(uuid, text, text) from public, anon;
grant execute on function public.pending_confirm(uuid, text, text) to authenticated;
