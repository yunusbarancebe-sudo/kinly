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

export function ayGecerliMi(ay: unknown): ay is string {
  return typeof ay === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(ay);
}

// "2026-11-28" → "28 Kasım, Cumartesi"
export function gunBasligi(tarih: string): string {
  const d = new Date(`${tarih}T12:00:00Z`);
  return new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", weekday: "long", timeZone: "UTC" }).format(d);
}
