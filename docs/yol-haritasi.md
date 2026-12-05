# Kinly yol haritası

## v1 güncellemesi (29.11.2026)
- ✅ Ana sayfa hızı: Vercel bölgesi Frankfurt (veritabanıyla aynı yer), tekrar okumalar önbellekte
- ✅ iPhone'da üstte kayma / buğulu logo: durum çubuğu düz koyu (ikon yeniden eklenmeli)
- ✅ İstek listesi kaldırıldı

## v1.1 – Aile kutusu (30.11.2026)
- 🧪 Aile içi olaylar: gelir/harcama, sabit ödeme, hedefe para, alışveriş bitti → eşin telefonuna anında push + 📬 Aile kutusu
- 🧪 Aileye mesaj yazma; ana sayfada okunmamış rozeti
- ⬜ (İleride) kişi bazında "hangi olaylar için bildirim gelsin" ayarı

## v1.2 – Maaş gününe göre ay (01.12.2026)
- 🧪 Cüzdan → Ay & limitler'den maaş günü; Cüzdan, ana sayfa ve Analiz o günden başlayan döneme göre (ör. 30 → Aralık = 30 Kas – 29 Ara). Sabit ödemeler takvim ayında kalır.

## v1.3 – Banka bildiriminden harcama (05.12.2026)
- 🧪 Enpara bildirimi ekrandayken arkaya çift dokun → Cüzdan'da "Bekleyen harcamalar"; kategori seç, tek dokunuşla ekle
- 🧪 "Hey Siri, kinly harcama" → "250 Migros"
- ⬜ (İleride) diğer bankaların bildirim kalıpları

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
- ✅ Telefonda ana ekrana ekleyip test

## Faz 1 – Supabase, giriş ve aile ✅
- ✅ Supabase projesi (Frankfurt), yerel ve Vercel ortam değişkenleri
- ✅ Giriş / kayıt: e-posta + şifre ("Confirm email" kapalı)
- ✅ Aile oluşturma, davet kodu, davet koduyla katılma
- ✅ Tablolar, RLS ve tablo izinleri (`supabase/migrations/` altındaki iki SQL, Supabase'de çalıştırıldı)
- ✅ Alt menü: Ana Sayfa · Kiler · Alışveriş · Cüzdan · Ayarlar
- ✅ Türkçe hata ekranı
- ✅ Canlıda hesap oluşturma ve giriş testi
- ⬜ Eşin davet koduyla katılma testi
- ⬜ (Sonra) Özel SMTP ile şifre sıfırlama

## Faz 2 – Kiler 🔄
Yapılanlar (1. parça):
- ✅ Tablolar: `pantry_products`, `pantry_batches` (her paket kendi SKT'si), `pantry_movements` (israf raporu için); `pantry_overview` görünümü; RLS + izinler (`supabase/migrations/20261129000000_kiler.sql`)
- ✅ Kiler listesi: arama, Kiler / İlaç dolabı sekmeleri, SKT yaklaşan / azalan / biten filtreleri
- ✅ Kamerayla barkod okuma (Android: yerleşik, iPhone: ZXing WASM) + Open Food Facts'ten ad/marka/görsel
- ✅ Ürün sayfası: +/−, "bozuldu/attım", SKT ile stok ekleme (önce SKT'si yakın olan düşer), paket listesi, düzenle/sil
- ✅ Ana sayfada SKT yaklaşan ve azalan özeti
- ✅ Telefonda barkod okutup ürün ekleme test edildi

2. parça (toplu tur, kod yazıldı · SQL çalıştırılıp test edilecek):
- 🧪 Ürün fotoğrafı çekme/yükleme (Supabase Storage `urun-gorselleri`)
- 🧪 Stok eklerken birim fiyat + mağaza → fiyat geçmişi (son / en düşük / ortalama)
- 🧪 "Ne pişirsem?": kilerdekilerle tarif önerisi, SKT'si yaklaşanlar önde, eksikleri listeye ekle

Kalanlar:
- ⬜ Google Sheets barkod kataloğu (Google hesabı kurulumu gerekiyor)

## Faz 3 – Alışveriş 🔄
Yapılanlar (1. parça):
- ✅ `shopping_items` tablosu + RLS + canlı güncelleme (`supabase/migrations/20261129010000_alisveris.sql`)
- ✅ Ortak liste: hızlı ekleme ("2 kg elma"), kilerden öneri, kategoriye göre gruplama, işaretle / sil
- ✅ Eşler arası anlık güncelleme (Supabase Realtime) + uygulama öne gelince yenileme
- ✅ Kilerden "Listeye ekle" ve "azalanların hepsini ekle" (liste + ana sayfa)
- ✅ "Alışverişi bitir": işaretli, kilerde kayıtlı ürünler stoka eklenir, liste temizlenir
- ✅ Telefonda iki kişiyle test edildi

2. parça (toplu tur, kod yazıldı · SQL çalıştırılıp test edilecek):
- ❌ Linkten istek listesi — v1 güncellemesinde kaldırıldı
- 🧪 Siri / Kısayollar: Ayarlar'dan kişisel anahtar + `/api/kisayol` ("Hey Siri, listeye ekle")

Kalanlar:
- ⬜ Fiş okuma (yapay zekâ / OCR anahtarı gerekiyor)

## Faz 4 – Cüzdan 🔄
Yapılanlar (1. parça):
- ✅ `transactions` ve `budgets` tabloları + RLS (`supabase/migrations/20261129020000_cuzdan.sql`)
- ✅ Gelir / harcama ekle, düzenle, sil (kategori, tarih, ödeme şekli, açıklama; "1.250,50" yazımı)
- ✅ Aylık görünüm: ay değiştirici, gelir / gider / kalan, günlere göre işlemler, kimin girdiği
- ✅ Kategori kırılımı (yüzde + çubuk)
- ✅ Aylık toplam ve kategori limitleri; %80 ve aşım uyarıları
- ✅ Ana sayfada bu ayın özeti
- ✅ Telefonda test edildi

2. parça (toplu tur, kod yazıldı · SQL çalıştırılıp test edilecek):
- 🧪 Sabit ödemeler, abonelikler, düzenli gelir (maaş): vade, gecikme, tek dokunuşla "Ödendi/Alındı" → Cüzdan'a işlenir; ana sayfada yaklaşan ödemeler
- 🧪 Birikim hedefleri: para ekle/çek, ilerleme, tarihe yetişmek için aylık gereken
- 🧪 Kredi kartları (numara yok; kesim/son ödeme günü, limit) + taksitler (bu ay / gelecek ay / kalan borç)
- 🧪 Garanti takibi (bitiş tarihi, kalan süre)
- 🧪 Analiz: son 6 ay gelir-gider grafiği, kategori karşılaştırması, günlük ortalama, israf raporu (son 30 gün)

## Faz 5 – Akıllı özellikler ve bildirimler 🔄
- 🧪 Elimdekilerle tarif önerisi (Faz 2'de)
- 🧪 İsraf raporu (Analiz'de)
- 🧪 Siri / Kısayollar (Faz 3'te)
- 🧪 Web Push bildirimleri: her sabah 09:00 özet (SKT bugün/yarın, ödeme günü, azalan). Vercel Cron → `/api/cron/bildirim`; Ayarlar'dan cihaz bazında aç/kapat
- ⬜ Google Sheets gece yedekleri — Google hesabı kurulumu gerekiyor

🧪 = kod hazır ve yayında, telefonda test bekliyor. (Bildirim zamanlayıcısı ve Siri ucu canlıda doğrulandı.) Bu turun SQL dosyaları (sırayla): `20261129030000_sabit_giderler.sql`, `20261129040000_hedefler_kartlar_garanti.sql`, `20261129050000_fiyat_istek_siri_foto.sql`, `20261129060000_bildirimler.sql` (sonuncusundaki `BURAYA_CRON_SECRET` gerçek değerle değiştirilir; birleşik ve doldurulmuş hali yerelde `supabase/CALISTIR-toplu-tur.sql`, git'e girmez).
