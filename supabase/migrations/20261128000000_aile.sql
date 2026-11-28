-- =====================================================================
-- Kinly · Faz 1 · Profiller, aileler, aile üyeliği ve güvenlik (RLS)
-- Supabase → SQL Editor'e yapıştırılıp "Run" ile çalıştırılır.
-- Kural: bir kullanıcı en fazla BİR aileye üyedir.
-- Sonraki fazlardaki her tablo `family_id` taşır ve RLS'de
--   family_id = public.my_family_id()
-- koşuluyla korunur.
-- =====================================================================

-- ---------- Tablolar ----------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 40),
  created_at timestamptz not null default now()
);

create table public.families (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  invite_code text not null unique,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.family_members (
  family_id uuid not null references public.families (id) on delete cascade,
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (family_id, user_id)
);

alter table public.profiles enable row level security;
alter table public.families enable row level security;
alter table public.family_members enable row level security;

-- Giriş yapmamış ziyaretçiler (anon) bu tablolara hiç dokunamaz.
revoke all on public.profiles, public.families, public.family_members from anon;

-- ---------- Yardımcı fonksiyonlar ----------

-- Giriş yapan kullanıcının ailesinin id'si (yoksa null).
create or replace function public.my_family_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select family_id from public.family_members where user_id = auth.uid()
$$;

-- 8 karakterlik davet kodu (karışan I, O, 0, 1 yok). Güçlü rastgelelik için
-- gen_random_uuid()'in tamamen rastgele baytları kullanılır.
create or replace function public.generate_invite_code()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; -- 32 karakter
  b bytea := uuid_send(gen_random_uuid());
  i int;
  code text := '';
begin
  foreach i in array array[0, 1, 2, 3, 4, 5, 10, 11] loop
    code := code || substr(alphabet, (get_byte(b, i) % 32) + 1, 1);
  end loop;
  return code;
end
$$;

-- ---------- RLS kuralları ----------

-- Profiller: kendini ve aynı ailedeki kişileri görebilirsin; sadece kendini düzenleyebilirsin.
create policy "profil: kendim ve ailem okur"
  on public.profiles for select to authenticated
  using (
    id = (select auth.uid())
    or id in (select user_id from public.family_members where family_id = (select public.my_family_id()))
  );

create policy "profil: kendimi düzenlerim"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Aileler: sadece kendi aileni görebilirsin. Oluşturma/katılma aşağıdaki fonksiyonlarla.
create policy "aile: üyeler okur"
  on public.families for select to authenticated
  using (id = (select public.my_family_id()));

-- Üyelik: sadece kendi ailenin üyelerini görebilirsin.
create policy "üyelik: aile içi okunur"
  on public.family_members for select to authenticated
  using (family_id = (select public.my_family_id()));

-- ---------- Yeni kullanıcıya otomatik profil ----------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- İşlemler (uygulama bunları çağırır) ----------

-- Profile isim kaydeder (yoksa profili oluşturur).
create or replace function public._save_display_name(uid uuid, p_display_name text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (uid, nullif(left(btrim(coalesce(p_display_name, '')), 40), ''))
  on conflict (id) do update
    set display_name = coalesce(excluded.display_name, public.profiles.display_name);
end
$$;

-- Yeni aile kurar, kurucuyu "owner" yapar, aile id'sini döner.
create or replace function public.create_family(p_name text, p_display_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  fid uuid;
  v_name text := left(btrim(coalesce(p_name, '')), 60);
begin
  if uid is null then
    raise exception 'Önce giriş yapmalısın.';
  end if;
  if exists (select 1 from public.family_members where user_id = uid) then
    raise exception 'Zaten bir aileye üyesin.';
  end if;
  if v_name = '' then
    raise exception 'Aile adı boş olamaz.';
  end if;

  perform public._save_display_name(uid, p_display_name);

  loop
    begin
      insert into public.families (name, invite_code, created_by)
      values (v_name, public.generate_invite_code(), uid)
      returning id into fid;
      exit;
    exception when unique_violation then
      -- Çok düşük ihtimal: aynı kod üretildi, tekrar dene.
    end;
  end loop;

  insert into public.family_members (family_id, user_id, role) values (fid, uid, 'owner');
  return fid;
end
$$;

-- Davet koduyla aileye katılır, aile id'sini döner.
create or replace function public.join_family(p_code text, p_display_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  fid uuid;
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
begin
  if uid is null then
    raise exception 'Önce giriş yapmalısın.';
  end if;
  if exists (select 1 from public.family_members where user_id = uid) then
    raise exception 'Zaten bir aileye üyesin.';
  end if;

  select id into fid from public.families where invite_code = v_code;
  if fid is null then
    raise exception 'Bu davet kodu bulunamadı. Kodu kontrol edip tekrar dene.';
  end if;

  perform public._save_display_name(uid, p_display_name);
  insert into public.family_members (family_id, user_id, role) values (fid, uid, 'member');
  return fid;
end
$$;

-- Aile kurucusu davet kodunu yeniler (eski kod geçersiz olur).
create or replace function public.regenerate_invite_code()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  fid uuid;
  new_code text;
begin
  select family_id into fid
  from public.family_members
  where user_id = uid and role = 'owner';
  if fid is null then
    raise exception 'Davet kodunu sadece aileyi kuran kişi yenileyebilir.';
  end if;

  loop
    begin
      new_code := public.generate_invite_code();
      update public.families set invite_code = new_code where id = fid;
      exit;
    exception when unique_violation then
    end;
  end loop;
  return new_code;
end
$$;

-- ---------- Yetkiler ----------

revoke execute on function
  public.my_family_id(),
  public.generate_invite_code(),
  public.handle_new_user(),
  public._save_display_name(uuid, text),
  public.create_family(text, text),
  public.join_family(text, text),
  public.regenerate_invite_code()
from public, anon, authenticated;

grant execute on function
  public.my_family_id(),
  public.create_family(text, text),
  public.join_family(text, text),
  public.regenerate_invite_code()
to authenticated;
