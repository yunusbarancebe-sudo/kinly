-- Kinly · Push bildirimleri (günlük özet: SKT, ödeme günü, azalan ürünler)

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  family_id uuid not null default public.my_family_id() references public.families (id) on delete cascade,
  endpoint text not null unique check (char_length(endpoint) <= 1000),
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  created_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
create policy "abonelik: kendim okurum" on public.push_subscriptions for select to authenticated
  using (user_id = (select auth.uid()));
create policy "abonelik: kendim eklerim" on public.push_subscriptions for insert to authenticated
  with check (user_id = (select auth.uid()) and family_id = (select public.my_family_id()));
create policy "abonelik: kendim silerim" on public.push_subscriptions for delete to authenticated
  using (user_id = (select auth.uid()));
revoke all on public.push_subscriptions from anon;
grant select, insert, delete on public.push_subscriptions to authenticated;

-- Sunucu tarafı gizli değerler (kimse doğrudan okuyamaz; sadece aşağıdaki fonksiyonlar).
create table if not exists public.app_secrets (key text primary key, value text not null);
alter table public.app_secrets enable row level security;
revoke all on public.app_secrets from anon, authenticated;

-- Günlük zamanlayıcının (Vercel Cron) çağırdığı fonksiyon: her abonelik için bildirim metnini döner.
create or replace function public.push_due_notifications(p_secret text)
returns table (endpoint text, p256dh text, auth text, title text, body text)
language plpgsql security definer set search_path = '' as $$
declare
  bugun date := (now() at time zone 'Europe/Istanbul')::date;
begin
  if p_secret is null or p_secret <> (select value from public.app_secrets where key = 'cron') then
    raise exception 'yetkisiz';
  end if;

  return query
  with skt as (
    select b.family_id, count(distinct b.product_id) as n,
           string_agg(distinct p.name, ', ') as adlar
    from public.pantry_batches b join public.pantry_products p on p.id = b.product_id
    where b.expires_on is not null and b.expires_on <= bugun + 1
    group by b.family_id
  ),
  azalan as (
    select p.family_id, count(*) as n
    from public.pantry_products p
    left join lateral (select coalesce(sum(q.quantity), 0) as qty from public.pantry_batches q where q.product_id = p.id) s on true
    where p.min_quantity > 0 and s.qty <= p.min_quantity
    group by p.family_id
  ),
  odeme as (
    select r.family_id, string_agg(r.name, ', ') as adlar
    from public.recurring_items r
    where r.active and r.kind = 'expense'
      and least(r.day_of_month, extract(day from (date_trunc('month', bugun) + interval '1 month - 1 day'))::int)
          between extract(day from bugun)::int and extract(day from bugun)::int + 1
      and not exists (
        select 1 from public.transactions t
        where t.recurring_id = r.id and t.occurred_on >= date_trunc('month', bugun)::date
      )
    group by r.family_id
  ),
  ozet as (
    select f.id as family_id,
      concat_ws(' · ',
        case when skt.n > 0 then '⏰ SKT: ' || left(skt.adlar, 60) end,
        case when odeme.adlar is not null then '📅 Ödeme: ' || left(odeme.adlar, 60) end,
        case when azalan.n > 0 then '📉 ' || azalan.n || ' ürün azaldı' end
      ) as govde
    from public.families f
    left join skt on skt.family_id = f.id
    left join azalan on azalan.family_id = f.id
    left join odeme on odeme.family_id = f.id
  )
  select s.endpoint, s.p256dh, s.auth, 'kinly'::text, o.govde
  from public.push_subscriptions s join ozet o on o.family_id = s.family_id
  where o.govde <> '';
end $$;

-- Süresi dolmuş aboneliği siler (tarayıcı 404/410 dönünce).
create or replace function public.push_remove_subscription(p_secret text, p_endpoint text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_secret is null or p_secret <> (select value from public.app_secrets where key = 'cron') then
    raise exception 'yetkisiz';
  end if;
  delete from public.push_subscriptions where endpoint = p_endpoint;
end $$;

revoke execute on function public.push_due_notifications(text), public.push_remove_subscription(text, text) from public, anon, authenticated;
grant execute on function public.push_due_notifications(text), public.push_remove_subscription(text, text) to anon;

-- ÖNEMLİ: Aşağıdaki satırda 'BURAYA_CRON_SECRET' yerine .env.local dosyasındaki CRON_SECRET değerini yaz.
insert into public.app_secrets (key, value) values ('cron', 'BURAYA_CRON_SECRET')
on conflict (key) do update set value = excluded.value;
