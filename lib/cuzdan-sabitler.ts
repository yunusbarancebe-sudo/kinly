// Cüzdan sabitleri ve yardımcıları (sunucu + tarayıcı).

export const GIDER_KATEGORILERI = [
  { kod: "market", ad: "Market", emoji: "🛒" },
  { kod: "fatura", ad: "Faturalar", emoji: "💡" },
  { kod: "kira", ad: "Kira, aidat", emoji: "🏠" },
  { kod: "ulasim", ad: "Ulaşım, yakıt", emoji: "🚗" },
  { kod: "yeme", ad: "Yeme-içme", emoji: "🍽️" },
  { kod: "saglik", ad: "Sağlık", emoji: "💊" },
  { kod: "egitim", ad: "Eğitim", emoji: "📚" },
  { kod: "giyim", ad: "Giyim", emoji: "👕" },
  { kod: "ev", ad: "Ev, eşya", emoji: "🛋️" },
  { kod: "cocuk", ad: "Çocuk", emoji: "🧸" },
  { kod: "eglence", ad: "Eğlence, tatil", emoji: "🎉" },
  { kod: "abonelik", ad: "Abonelik", emoji: "📺" },
  { kod: "kredi", ad: "Kredi, kart borcu", emoji: "💳" },
  { kod: "hediye", ad: "Hediye", emoji: "🎁" },
  { kod: "diger", ad: "Diğer", emoji: "📦" },
] as const;

export const GELIR_KATEGORILERI = [
  { kod: "maas", ad: "Maaş", emoji: "💼" },
  { kod: "ek-gelir", ad: "Ek gelir", emoji: "➕" },
  { kod: "kira-geliri", ad: "Kira geliri", emoji: "🏘️" },
  { kod: "yatirim", ad: "Yatırım getirisi", emoji: "📈" },
  { kod: "diger-gelir", ad: "Diğer gelir", emoji: "💰" },
] as const;

export type IslemTuru = "income" | "expense";

export function cuzdanKategori(kod: string) {
  return (
    [...GIDER_KATEGORILERI, ...GELIR_KATEGORILERI].find((k) => k.kod === kod) ?? {
      kod,
      ad: "Diğer",
      emoji: "📦",
    }
  );
}

export const ODEME_SEKILLERI = [
  { kod: "kart", ad: "Kart" },
  { kod: "nakit", ad: "Nakit" },
  { kod: "havale", ad: "Havale/EFT" },
] as const;

const TL = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 2 });
const TL_YUVARLAK = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 });

export function tl(tutar: number, yuvarla = false): string {
  return (yuvarla ? TL_YUVARLAK : TL).format(tutar);
}

// "1.250,50", "1250.5", "1250" gibi Türkçe/İngilizce yazımları sayıya çevirir.
export function tutarCoz(ham: string): number | null {
  let s = ham.trim().replace(/[₺\s]/g, "").replace(/tl$/i, "");
  if (!s) return null;
  if (s.includes(",")) {
    s = s.replace(/\./g, "").replace(",", ".");
  } else if ((s.match(/\./g) ?? []).length > 1 || /\.\d{3}$/.test(s)) {
    s = s.replace(/\./g, ""); // 1.250 veya 1.250.000 → binlik ayırıcı
  }
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
}

const AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];

// "2026-11" → "Kasım 2026"
export function ayAdi(ay: string): string {
  const [y, m] = ay.split("-").map(Number);
  return `${AYLAR[m - 1]} ${y}`;
}

// "2026-11", +1 → "2026-12"
export function ayKaydir(ay: string, fark: number): string {
  const [y, m] = ay.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + fark, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

// --- Maaş gününe göre dönem ---
// gun = 1 → takvim ayı. gun >= 15 → dönem bittiği ayın adını alır (30 Kasım – 29 Aralık = "Aralık").
// 2..14 → dönem başladığı ayın adını alır (5 Kasım – 4 Aralık = "Kasım").
// Kısa aylarda gün, ayın son gününe çekilir (30 → Şubat'ta 28/29).

function gunluTarih(ay: string, gun: number): string {
  const [y, m] = ay.split("-").map(Number);
  const sonGun = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return `${ay}-${String(Math.min(gun, sonGun)).padStart(2, "0")}`;
}

// Dönemin ilk günü ve bitişi (bitis dahil değil), "YYYY-AA-GG".
export function donemAraligi(ay: string, gun: number): { baslangic: string; bitis: string } {
  if (gun <= 1) return { baslangic: `${ay}-01`, bitis: `${ayKaydir(ay, 1)}-01` };
  const ilkAy = gun >= 15 ? ayKaydir(ay, -1) : ay;
  return { baslangic: gunluTarih(ilkAy, gun), bitis: gunluTarih(ayKaydir(ilkAy, 1), gun) };
}

// Bir tarihin hangi döneme ("YYYY-AA") düştüğü.
export function tarihinDonemi(tarih: string, gun: number): string {
  const ay = tarih.slice(0, 7);
  for (const aday of [ay, ayKaydir(ay, 1), ayKaydir(ay, -1)]) {
    const { baslangic, bitis } = donemAraligi(aday, gun);
    if (tarih >= baslangic && tarih < bitis) return aday;
  }
  return ay;
}

const KISA_TARIH = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", timeZone: "UTC" });

// "30 Kas – 29 Ara"
export function donemEtiketi(ay: string, gun: number): string {
  const { baslangic, bitis } = donemAraligi(ay, gun);
  const son = new Date(Date.parse(`${bitis}T12:00:00Z`) - 86_400_000);
  return `${KISA_TARIH.format(new Date(`${baslangic}T12:00:00Z`))} – ${KISA_TARIH.format(son)}`;
}

export function ayGecerliMi(ay: unknown): ay is string {
  return typeof ay === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(ay);
}

// "2026-11-28" → "28 Kasım, Cumartesi"
export function gunBasligi(tarih: string): string {
  const d = new Date(`${tarih}T12:00:00Z`);
  return new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", weekday: "long", timeZone: "UTC" }).format(d);
}
