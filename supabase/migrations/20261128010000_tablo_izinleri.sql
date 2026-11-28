-- =====================================================================
-- Kinly · Faz 1 düzeltme · Tablo izinleri
-- Yeni Supabase projeleri public şemadaki yeni tablolara otomatik izin
-- vermiyor; giriş yapmış kullanıcılar (authenticated) için açıkça veriyoruz.
-- Hangi SATIRLARI görebilecekleri yine RLS kurallarıyla sınırlı.
-- Yazma işlemleri (aile kurma/katılma) fonksiyonlarla yapıldığı için
-- tablolara doğrudan ekleme/silme izni verilmiyor.
-- =====================================================================

grant usage on schema public to authenticated;

grant select on public.profiles, public.families, public.family_members to authenticated;

-- Kullanıcı sadece kendi adını değiştirebilir (RLS: sadece kendi satırı).
grant update (display_name) on public.profiles to authenticated;
