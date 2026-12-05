# Kinly – proje hafızası

@AGENTS.md

## Kullanıcıyla çalışma şekli
- Proje sahibi kodlama bilmiyor. Her adımı **Türkçe, sade dille** anlat.
- Kullanıcıdan bir şey istenirken nereye tıklayacağını **tek tek** yaz (menü adı, buton adı).
- Arayüz metinlerinin tamamı **Türkçe**.

## Uygulama
Kinly, ailenin ev stoğunu ve bütçesini yönettiği bir **PWA** (iPhone ve Android'de ana ekrana eklenen web uygulaması).
Slogan: **"Evin ve bütçenin ortak defteri"**.

- **Aile bazlı:** her aile kendi alanını kurar, eşini davet koduyla ekler, aileler birbirinin verisini göremez.
- **Kiler:** kamerayla barkod okuma, stok ekleme/çıkarma, manuel giriş, ürün görseli, SKT takibi ve bildirimi, düşük stok uyarısı, ilaç dolabı, elimdekilerle tarif önerisi.
- **Alışveriş:** ortak liste, fiş okuma, linkten wish list, fiyat geçmişi.
- **Cüzdan:** maaş/gelir, harcama, kategori kırılımı ve analiz, sabit giderler ve abonelikler, bütçe limiti, taksit ve kredi kartı takibi, birikim hedefleri, israf raporu, garanti takibi.
- **Siri/Kısayollar** ile listeye sesli ekleme.

## Teknik
- **Next.js 16 (App Router) + TypeScript + Tailwind CSS 4**, Turbopack. `cacheComponents` ve `partialPrefetching` açık.
  - Bu Next.js sürümü yeni: kod yazmadan önce `node_modules/next/dist/docs/` içindeki ilgili rehbere bak.
- **PWA:** `app/manifest.ts`, `public/sw.js` (service worker, `app/sw-register.tsx` ile yalnızca production'da kaydedilir), ikonlar.
- **Veritabanı ve giriş:** Supabase (bölge **Frankfurt / eu-central-1**), satır bazlı güvenlik (**RLS**) ile aile ayrımı. Her tabloda `family_id` olacak; RLS politikaları kullanıcının üyesi olduğu aileyle sınırlayacak.
- **Google Sheets:** barkod kataloğu ve gece yedekleri (sonraki fazlarda).
- **Kod:** GitHub'da gizli depo `yunusbarancebe-sudo/kinly`. **Yayın:** Vercel, kalıcı adres **https://kinly-sepia.vercel.app** (main dalına her push otomatik yayınlanır). Deployment Protection "Standard": kalıcı adres herkese açık, deneme adresleri Vercel girişi ister.
- Git commit kimliği bu depoya özel: `yunusbarancebe-sudo <yunusbarancebe-sudo@users.noreply.github.com>` (iş e-postası kullanılmıyor). Push için Claude'un kendi kabuğu GitHub girişi açamaz; push kullanıcının Terminal panelinde yapılır.
- Ortam değişkenleri: `.env.example` şablon; gerçek değerler `.env.local` dosyasında (git'e girmez) ve Vercel → Settings → Environment Variables'da.

### Supabase
- Proje: `https://beygyukrnsieoniwwsul.supabase.co` (Frankfurt). Uygulama sadece **publishable key** kullanır (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`); secret/service_role anahtar kullanılmıyor.
  - ⚠️ 29.11.2026: Vercel'de bu değişkene yanlışlıkla secret anahtar konmuştu (belirti: anonim RPC'ler Vercel'de "permission denied for function", yerelde çalışıyor). Düzeltildi, eski secret anahtar iptal edildi. Vercel'deki değer mutlaka `sb_publishable_` ile başlamalı.
- Şema değişiklikleri `supabase/migrations/` altında SQL dosyası olarak tutulur; kullanıcı bunları Supabase → **SQL Editor**'e yapıştırıp **Run** ile çalıştırır (CLI yok).
- **Giriş:** e-posta + şifre (`signUp` / `signInWithPassword`). Supabase'de **"Confirm email" kapalı** (Authentication → Sign In / Providers → Email). Neden: ücretsiz planda özel SMTP olmadan e-posta şablonları düzenlenemiyor, bu yüzden e-posta kodu (OTP) kullanılamadı; sihirli link de iPhone'da PWA'ya geçmiyor. İleride özel SMTP (Resend/Gmail) kurulursa şifre sıfırlama ve e-posta doğrulama eklenebilir.
- **Aile modeli:** `profiles`, `families` (8 haneli `invite_code`), `family_members` (kullanıcı başına tek aile, rol `owner`/`member`). Yazma işlemleri doğrudan tabloya değil, `security definer` fonksiyonlarla: `create_family`, `join_family`, `regenerate_invite_code`.
- **İzin kuralı (önemli):** Bu Supabase projesi yeni tablolara `authenticated` rolü için otomatik izin VERMİYOR. Her yeni tabloda açıkça `grant select, insert, update, delete on public.<tablo> to authenticated;` (gerekenler) yazılmalı; yoksa "permission denied for table" hatası çıkar.
- **RLS kuralı:** her yeni aile tablosunda `family_id uuid not null references families` + politika `family_id = (select public.my_family_id())`.
- Kod tarafı: `lib/supabase/server.ts` (sunucu istemcisi), `proxy.ts` (oturum yenileme + /giris yönlendirmesi), `lib/aile.ts` (oturum/aile okuma; `getOturum`, `getAileliOturum`, `getAileUyeleri`).
- Cache Components açık: oturum okuyan her bileşen `<Suspense>` içinde olmalı (yoksa derleme hatası). Supabase oturum kontrolü `Date.now()` kullandığı için `getOturum` başında `await connection()` var; yeni veri okuma fonksiyonları da `getOturum`/`getAileliOturum` üzerinden gitmeli.
- Canlı hata ayıklama: Vercel → kinly → **Logs** sayfası sunucu hatalarını gösterir (kullanıcının gördüğü "hata kodu" = log'daki `digest`).

### Kiler (Faz 2)
- Tablolar: `pantry_products` (aile kataloğu; `family_id` varsayılanı `my_family_id()`), `pantry_batches` (stok partileri, her biri kendi `expires_on`), `pantry_movements` (purchase/consume/waste/adjust; israf raporu buradan). Liste için `pantry_overview` görünümü (toplam miktar + en yakın SKT, `security_invoker`).
- Stok değişikliği sadece fonksiyonlarla: `pantry_add_stock`, `pantry_remove_stock` (önce SKT'si en yakın parti), `pantry_remove_batch`.
- Kod: `lib/kiler.ts` (okuma), `lib/kiler-sabitler.ts` (kategoriler, birimler, SKT hesapları, Türkiye saati), `app/(uygulama)/kiler/` (liste, `yeni`, `[id]`, `actions.ts`).
- Barkod: `components/barkod-okuyucu.tsx`. Yerleşik `BarcodeDetector` yoksa `barcode-detector/ponyfill` (ZXing WASM). WASM dosyası `postinstall` ile `public/zxing/`'e kopyalanır (git'e girmez). Ürün bilgisi Open Food Facts API'den (anahtar gerekmez); sadece `images.openfoodfacts.org` görsellerine izin var.

### Alışveriş (Faz 3)
- Tablo: `shopping_items` (isteğe bağlı `product_id` ile kilere bağlı; `checked`). Realtime yayınında (`supabase_realtime`).
- Fonksiyonlar: `shopping_add_from_pantry`, `shopping_add_low_stock`, `shopping_complete` (işaretli + kilere bağlı olanları `pantry_add_stock` ile stoka ekler, işaretlileri siler).
- Kod: `lib/alisveris.ts`, `app/(uygulama)/alisveris/` (liste + `actions.ts`; "2 kg elma" ayrıştırma orada). Canlı güncelleme: `components/canli-yenile.tsx` (tarayıcı istemcisi `lib/supabase/client.ts`, değişiklikte `router.refresh()`).

### Cüzdan (Faz 4)
- Tablolar: `transactions` (kind income/expense, amount TL, category, occurred_on, payment_method, note), `budgets` (family_id + category birincil anahtar; `toplam` = genel aylık limit).
- Maaş günü dönemi: `families.month_start_day` (1 = takvim ayı; `set_month_start_day()` ile), oturumda `aile.donemGunu`. Yardımcılar `donemAraligi`, `tarihinDonemi`, `donemEtiketi` (gün ≥15 → dönem bittiği ayın adını alır). Cüzdan sayfası `?ay=` ya da `?gun=YYYY-AA-GG` alır. Sabit ödemeler takvim ayında kalır.
- Kod: `lib/cuzdan.ts` (`getAyOzeti`, `getBuDonem`, `getButceler`, `getIslem`), `lib/cuzdan-sabitler.ts` (kategoriler, `tl()` biçimleme, `tutarCoz()` "1.250,50" ayrıştırma, ay yardımcıları), `app/(uygulama)/cuzdan/` (aylık sayfa `?ay=YYYY-AA`, `yeni`, `[id]`, `butce`, `actions.ts`).

### Toplu tur (Faz 4-5 ek özellikler)
- Sabit ödemeler: `recurring_items` + `transactions.recurring_id` (bu ay ödendi mi = o ay recurring_id'li işlem var mı). Kod: `lib/sabit.ts`, `app/(uygulama)/cuzdan/sabit/`.
- Hedefler / kartlar / taksitler / garantiler: `savings_goals` + `savings_contributions`, `credit_cards` (kart numarası SAKLANMAZ), `installments` (aylık = toplam/sayı, `first_month`), `warranties`. Kod: `lib/finans.ts`, `app/(uygulama)/cuzdan/{hedefler,kartlar,garantiler}/`, işlemler `cuzdan/finans-actions.ts`. Ortak form kabı: `components/eylem-formu.tsx`.
- Analiz + israf: `lib/analiz.ts`, `cuzdan/analiz/` (israf = `pantry_movements` reason waste × son `price_records` fiyatı).
- Fiyat geçmişi: `price_records`; stok eklerken isteğe bağlı fiyat/mağaza. (İstek listesi v1'de kaldırıldı; `wishlist_items` tablosu `20261129070000_istek_listesi_kaldir.sql` ile silinir.)
- Performans: Vercel fonksiyon bölgesi `vercel.json` → `regions: ["fra1"]` (Supabase de Frankfurt). Aynı istekte tekrar okunan veriler React `cache()` ile sarılı (`getOturum`, `getAileUyeleri`, `getKilerUrunleri`, `getButceler`, `getSabitDurumlari`).
- iPhone: `appleWebApp.statusBarStyle = "black"` (yarı saydam değil). iOS bu ayarı ana ekrana eklerken saklar; değişirse ikon silinip yeniden eklenmeli.
- Siri: `api_tokens` (sadece SHA-256 özeti), `create_shortcut_token()`, anonim çağrılabilen `shopping_add_by_token()`; uç nokta `app/api/kisayol/route.ts` (proxy'de herkese açık yol).
- Tarifler: `lib/tarifler.ts` (statik ~25 ev tarifi, anahtar kelime eşleşmesi), `kiler/tarifler/`.
- Fotoğraf: Storage bucket `urun-gorselleri` (herkese açık okuma, aile klasörüne yazma `family_id/…`), `components/foto-yukle.tsx` (640 px JPEG'e küçültür).

### Bekleyen harcamalar (banka bildirimi → Cüzdan)
- iPhone başka uygulamanın bildirimini okuyamaz; çözüm: Kısayollar + Arkaya Dokunma → Ekran Görüntüsü Al → Görüntüden Metni Ayıkla → `POST /api/kisayol/harcama` (Siri anahtarıyla). Siri ile "250 Migros" da aynı uca gider (`kaynak: siri`).
- `lib/harcama-ayikla.ts`: Enpara kalıbı ("GG/AA/YYYY tarihinde <no>-<YER> <ŞEHİR> TR firmasında X,XX TL tutarında harcama"), birden çok bildirim, serbest metin, mağaza adından kategori tahmini.
- Tablo `pending_expenses` (aile okur/siler); `pending_add_by_token` (anonim, aynı tutar+yer+gün tekrar eklenmez), `pending_confirm` (işlemi yazar, bekleyeni siler). Kod: `lib/bekleyen.ts`, `cuzdan/bekleyen-harcamalar.tsx`, `cuzdan/bekleyen-actions.ts`; ana sayfada uyarı kartı; kurulum talimatı Ayarlar → Kısayollar.

### Aile kutusu (aile içi olaylar + mesajlar)
- Tablo `family_notifications` (kind: gelir/gider/odeme/hedef/alisveris/mesaj/diger; realtime yayınında). `profiles.inbox_seen_at` okunmamış sayısı için.
- `notify_family(kind, title, body, url)` olayı yazar ve diğer üyelerin push aboneliklerini döner; gönderim `lib/aile-bildirim.ts` → `aileyeBildir()` (hata asıl işlemi bozmaz). Yeni bir aile olayı eklemek = ilgili Server Action'da `await aileyeBildir(...)`.
- Şu an bağlı olaylar: gelir/harcama ekleme (`cuzdan/actions.ts`), sabit ödeme "ödendi" (`cuzdan/sabit/actions.ts`), hedefe para (`cuzdan/finans-actions.ts`), alışverişi bitir (`alisveris/actions.ts`), mesaj (`bildirimler/actions.ts`).
- Sayfa: `app/(uygulama)/bildirimler/`; ana sayfada 📬 zil + okunmamış rozeti.

### Bildirimler
- `push_subscriptions` (cihaz başına), `app_secrets` (kimse okuyamaz; `cron` anahtarı). `push_due_notifications(secret)` aile başına günlük özet metni üretir; `/api/cron/bildirim` (Vercel Cron, `vercel.json`, 06:00 UTC = 09:00 TR) `web-push` ile gönderir, 404/410'da aboneliği siler.
- Ortam değişkenleri (yerelde `.env.local`, Vercel'de de olmalı): `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `CRON_SECRET`. `NEXT_PUBLIC_` olanlar derleme anında gömülür → Vercel'e ekledikten sonra yeniden yayın gerekir.
- iPhone'da push sadece ana ekrana eklenmiş uygulamada (iOS 16.4+) çalışır.

### Dosya düzeni
- `app/giris/` – e-posta + şifre ile giriş / hesap oluşturma
- `app/aile/` – aile kur / davet koduyla katıl
- `app/(uygulama)/` – giriş yapmış ve ailesi olan kullanıcının sayfaları (alt menülü): ana sayfa, `kiler`, `alisveris`, `cuzdan`, `ayarlar`
- `app/cevrimdisi/` – internet yokken gösterilen sayfa
- `components/` – ortak arayüz parçaları (`ui.tsx`, `alt-menu.tsx`, `sayfa-basligi.tsx`)
- `app/layout.tsx` – genel iskelet, Nunito yazı tipi, metadata/viewport (tema rengi, iOS ayarları)
- `app/kinly-logo.tsx` – kavanoz logosu bileşeni
- `app/globals.css` – marka renkleri Tailwind teması olarak (`bg-zemin`, `bg-kart`, `text-vurgu`, `text-yazi`, `text-yazi-2`)
- `app/icon.svg`, `app/favicon.ico`, `app/apple-icon.png` – tarayıcı ve iPhone ikonları
- `public/icons/` – Android ikonları (192, 512, maskable 512)
- `scripts/generate-icons.mjs` – tüm ikonları logodan yeniden üretir: `npm run icons`
- `docs/yol-haritasi.md` – fazlar ve yapılacaklar

### Komutlar
- `npm run dev` – geliştirme sunucusu (http://localhost:3000)
- `npm run build` – yayın derlemesi (push etmeden önce hatasız geçmeli)
- `npm run lint` – kod kontrolü
- `npm run icons` – ikonları yeniden üret

### Windows notu
Kullanıcının bilgisayarı Windows 11 / PowerShell. Node.js ve Git winget ile kuruldu. PowerShell'de `npm` yerine `npm.cmd`, `npx` yerine `npx.cmd` kullan.

## Marka
- **Koyu tema, 60-30-10 kuralı:**
  - Zemin `#0F1B17` (%60)
  - Kartlar `#1F4B3D` (%30)
  - Vurgu `#F47C9C` (%10)
  - Yazı `#E9F2EE`, ikincil yazı `#A9C4B8`
- **Yazı tipi:** Nunito (kalın başlıklar). Marka adı her zaman küçük harf: **"kinly"**.
- **Logo (kavanoz):** zümrüt `#1F4B3D` yuvarlak köşeli kare zemin üzerine:

```svg
<svg viewBox="0 0 100 100"><rect x="32" y="16" width="36" height="10" rx="4" fill="#F47C9C"/><rect x="24" y="30" width="52" height="54" rx="14" fill="none" stroke="#E9F2EE" stroke-width="6"/><path d="M50 72 C37 63 35 54 41 50 C45 47 50 50 50 53 C50 50 55 47 59 50 C65 54 63 63 50 72 Z" fill="#F47C9C"/></svg>
```

## Çalışma akışı (her oturumda böyle yapıyoruz)
1. Kodu yaz → `npm.cmd run lint` + `npm.cmd run build` hatasız olmalı. PowerShell'de her komuttan önce PATH yenile:
   `$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')`
2. Veritabanı değişikliği varsa: `supabase/migrations/` altına yeni SQL dosyası yaz (RLS + `grant` unutma), içeriği `Set-Clipboard` ile panoya koy, kullanıcı Supabase → SQL Editor → yeni sorgu → Ctrl+V → Run yapar. **SQL çalıştırılmadan o tabloyu kullanan kodu push etme** (canlı site bozulur).
3. `git commit` Claude'un kabuğunda yapılır; `git push` ise kullanıcının Terminal panelinde (`& 'C:\Program Files\Git\cmd\git.exe' push`) çünkü GitHub girişi orada.
4. Vercel main'e her push'ta otomatik yayınlar (~1-2 dk). Yayını Vercel → Deployments'tan veya canlı uç noktayı yoklayarak doğrula.
5. Gizli değerler (API anahtarı, şifre) sitelere Claude tarafından YAZILMAZ; değer `.env.local`'da/panoda hazırlanır, kullanıcı yapıştırır.
6. Giriş gerektiren ekranları Claude canlıda göremez; telefonda testi kullanıcı yapar, sorun olursa Vercel → Logs'a bakılır.
7. Kullanıcının kota tercihi: uzun toplu işlerde `get_usage` ile kotayı izle; haftalık kota ~%98'e gelirse dur, ek kredi (extra usage) kullanma.

## Durum
Güncel faz ve yapılacaklar için: [docs/yol-haritasi.md](docs/yol-haritasi.md)
- Son durum (29.11.2026): Faz 0-4 ve Faz 5'in çoğu yayında. 🧪 işaretli özellikler telefonda test bekliyor.
- Sıradaki adaylar: telefon testlerinden gelen düzeltmeler, fiş okuma (yapay zekâ anahtarı gerekir), Google Sheets barkod kataloğu + gece yedekleri (Google hesabı gerekir).
