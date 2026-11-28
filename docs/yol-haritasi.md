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

Kalanlar:
- ⬜ Ürün görselini telefondan fotoğraf çekerek ekleme (Supabase Storage)
- ⬜ Google Sheets barkod kataloğu (Open Food Facts'te olmayan Türk ürünleri için)
- (SKT ve düşük stok **bildirimleri** Faz 5'te; elimdekilerle tarif önerisi Faz 5'te)

## Faz 3 – Alışveriş 🔄
Yapılanlar (1. parça):
- ✅ `shopping_items` tablosu + RLS + canlı güncelleme (`supabase/migrations/20261129010000_alisveris.sql`)
- ✅ Ortak liste: hızlı ekleme ("2 kg elma"), kilerden öneri, kategoriye göre gruplama, işaretle / sil
- ✅ Eşler arası anlık güncelleme (Supabase Realtime) + uygulama öne gelince yenileme
- ✅ Kilerden "Listeye ekle" ve "azalanların hepsini ekle" (liste + ana sayfa)
- ✅ "Alışverişi bitir": işaretli, kilerde kayıtlı ürünler stoka eklenir, liste temizlenir
- ✅ Telefonda iki kişiyle test edildi

Kalanlar:
- Fiş okuma (fotoğraftan kalemler ve fiyatlar)
- Fiyat geçmişi
- Linkten wish list

## Faz 4 – Cüzdan 🔄
Yapılanlar (1. parça):
- ✅ `transactions` ve `budgets` tabloları + RLS (`supabase/migrations/20261129020000_cuzdan.sql`)
- ✅ Gelir / harcama ekle, düzenle, sil (kategori, tarih, ödeme şekli, açıklama; "1.250,50" yazımı)
- ✅ Aylık görünüm: ay değiştirici, gelir / gider / kalan, günlere göre işlemler, kimin girdiği
- ✅ Kategori kırılımı (yüzde + çubuk)
- ✅ Aylık toplam ve kategori limitleri; %80 ve aşım uyarıları
- ✅ Ana sayfada bu ayın özeti
- ✅ Telefonda test edildi

Kalanlar:
- ⬜ Sabit giderler ve abonelikler (her ay hatırlatma + tek dokunuşla "ödendi")
- ⬜ Taksit ve kredi kartı takibi
- ⬜ Birikim hedefleri
- ⬜ Garanti takibi
- ⬜ Aylar arası karşılaştırma grafikleri

## Faz 5 – Akıllı özellikler ve bildirimler ⬜
- Web Push bildirimleri (SKT, düşük stok, bütçe aşımı)
- Elimdekilerle tarif önerisi
- İsraf raporu (SKT'si geçen ürünlerin maliyeti)
- Siri / Kısayollar ile listeye sesli ekleme
- Google Sheets gece yedekleri
