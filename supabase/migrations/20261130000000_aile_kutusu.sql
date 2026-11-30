-- Kinly · Aile kutusu: aile içi olay bildirimleri ve mesajlar

create table public.family_notifications (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null default public.my_family_id() references public.families (id) on delete cascade,
  actor_id uuid default auth.uid() references public.profiles (id) on delete set null,
  kind text not null check (kind in ('gelir', 'gider', 'odeme', 'hedef', 'alisveris', 'mesaj', 'diger')),
  title text not null check (char_length(title) between 1 and 120),
  body text check (char_length(body) <= 500),
  url text check (char_length(url) <= 200),
  created_at timestamptz not null default now()
);
create index family_notifications_family_idx on public.family_notifications (family_id, created_at desc);

alter table public.family_notifications enable row level security;
create policy "kutu: aile okur" on public.family_notifications for select to authenticated
  using (family_id = (select public.my_family_id()));
create policy "kutu: kendi kaydımı silerim" on public.family_notifications for delete to authenticated
  using (actor_id = (select auth.uid()) and family_id = (select public.my_family_id()));
revoke all on public.family_notifications from anon;
grant select, delete on public.family_notifications to authenticated;

-- Canlı güncelleme
alter publication supabase_realtime add table public.family_notifications;

-- Okunmamış sayısı için: kullanıcının kutuya en son baktığı an
alter table public.profiles add column if not exists inbox_seen_at timestamptz not null default now();
grant update (inbox_seen_at) on public.profiles to authenticated;

-- Bildirimi kaydeder ve diğer aile üyelerinin push aboneliklerini döner (gönderimi uygulama yapar).
create or replace function public.notify_family(p_kind text, p_title text, p_body text default null, p_url text default null)
returns table (endpoint text, p256dh text, auth text)
language plpgsql security definer set search_path = '' as $$
declare
  fid uuid := public.my_family_id();
begin
  if fid is null then raise exception 'Önce bir aileye katılmalısın.'; end if;
  insert into public.family_notifications (family_id, actor_id, kind, title, body, url)
  values (fid, auth.uid(), p_kind, left(btrim(p_title), 120), nullif(left(btrim(coalesce(p_body, '')), 500), ''), left(p_url, 200));

  return query
    select s.endpoint, s.p256dh, s.auth
    from public.push_subscriptions s
    where s.family_id = fid and s.user_id <> auth.uid();
end $$;

revoke execute on function public.notify_family(text, text, text, text) from public, anon, authenticated;
grant execute on function public.notify_family(text, text, text, text) to authenticated;
