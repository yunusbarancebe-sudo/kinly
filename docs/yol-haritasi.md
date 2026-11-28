# Kinly yol haritası

Durum işaretleri: ✅ bitti · 🔄 sürüyor · ⬜ bekliyor

## Faz 0 – Kurulum ✅
- ✅ Node.js ve Git kurulumu
- ✅ Next.js (App Router) + TypeScript + Tailwind projesi
- ✅ Logodan ikonlar (favicon, apple-touch-icon, Android 192/512/maskable) ve manifest
- ✅ Temel service worker (çevrimdışı açılış ekranı)
- ✅ Açılış ekranı (logo, "kinly", slogan, marka renkleri)
- ✅ CLAUDE.md, yol haritası, .env.example
- ✅ Git ve ilk commit
- ✅ GitHub'da gizli `kinly` deposu ve ilk push (github.com/yunusbarancebe-sudo/kinly)
- ✅ Vercel'e bağlama, yayın adresi: https://kinly-sepia.vercel.app (Deployment Protection: Standard)
- ⬜ iPhone ve Android'de ana ekrana ekleyip test (kullanıcı yapacak)

## Faz 1 – Supabase, giriş ve aile 🔄
- ✅ Supabase projesi (Frankfurt), yerel ortam değişkenleri
- ⬜ Vercel ortam değişkenleri
- ✅ Giriş / kayıt: e-posta + şifre (kod yazıldı) · ⬜ Supabase'de "Confirm email" kapatılması
- ⬜ (Sonra) Özel SMTP ile şifre sıfırlama
- ✅ Aile oluşturma, davet kodu, davet koduyla katılma (kod yazıldı)
- ✅ Tablolar ve RLS SQL'i hazır (`supabase/migrations/20261128000000_aile.sql`) · ⬜ Supabase'de çalıştırılması
- ✅ Alt menü: Ana Sayfa · Kiler · Alışveriş · Cüzdan · Ayarlar
- ⬜ İki hesapla uçtan uca test (kur → davet → katıl → aileler birbirini görmüyor)

## Faz 2 – Kiler ⬜
- Ürün ve stok tabloları, manuel ekleme/çıkarma
- Kamerayla barkod okuma
- Ürün görseli
- SKT takibi, düşük stok uyarısı
- İlaç dolabı
- Google Sheets barkod kataloğu entegrasyonu

## Faz 3 – Alışveriş ⬜
- Ortak alışveriş listesi (gerçek zamanlı)
- Kilerden "bitti → listeye ekle"
- Fiş okuma (fotoğraftan kalemler ve fiyatlar)
- Fiyat geçmişi
- Linkten wish list

## Faz 4 – Cüzdan ⬜
- Gelir (maaş) ve harcama kayıtları
- Kategori kırılımı ve analiz grafikleri
- Sabit giderler ve abonelikler
- Bütçe limiti ve uyarılar
- Taksit ve kredi kartı takibi
- Birikim hedefleri
- Garanti takibi

## Faz 5 – Akıllı özellikler ve bildirimler ⬜
- Web Push bildirimleri (SKT, düşük stok, bütçe aşımı)
- Elimdekilerle tarif önerisi
- İsraf raporu (SKT'si geçen ürünlerin maliyeti)
- Siri / Kısayollar ile listeye sesli ekleme
- Google Sheets gece yedekleri
