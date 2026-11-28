// Kiler için sabitler ve yardımcılar (hem sunucu hem tarayıcıda kullanılabilir).

export const KATEGORILER = [
  { kod: "sut", ad: "Süt ürünleri", emoji: "🥛" },
  { kod: "kahvalti", ad: "Kahvaltılık", emoji: "🍯" },
  { kod: "et", ad: "Et, tavuk, balık", emoji: "🍗" },
  { kod: "meyve-sebze", ad: "Meyve, sebze", emoji: "🥕" },
  { kod: "bakliyat", ad: "Bakliyat, makarna", emoji: "🍝" },
  { kod: "konserve", ad: "Konserve, sos", emoji: "🥫" },
  { kod: "atistirmalik", ad: "Atıştırmalık", emoji: "🍪" },
  { kod: "icecek", ad: "İçecek", emoji: "🧃" },
  { kod: "donuk", ad: "Dondurulmuş", emoji: "🧊" },
  { kod: "baharat", ad: "Baharat, yağ", emoji: "🧂" },
  { kod: "temizlik", ad: "Temizlik", emoji: "🧽" },
  { kod: "bakim", ad: "Kişisel bakım", emoji: "🧴" },
  { kod: "bebek", ad: "Bebek", emoji: "🍼" },
  { kod: "ilac", ad: "İlaç, sağlık", emoji: "💊" },
  { kod: "diger", ad: "Diğer", emoji: "📦" },
] as const;

export type KategoriKodu = (typeof KATEGORILER)[number]["kod"];

export function kategori(kod: string) {
  return KATEGORILER.find((k) => k.kod === kod) ?? KATEGORILER[KATEGORILER.length - 1];
}

export const BIRIMLER = [
  { kod: "adet", ad: "adet" },
  { kod: "paket", ad: "paket" },
  { kod: "kg", ad: "kg" },
  { kod: "g", ad: "gram" },
  { kod: "lt", ad: "litre" },
  { kod: "ml", ad: "ml" },
] as const;

export type BirimKodu = (typeof BIRIMLER)[number]["kod"];

// SKT bu kadar gün (veya daha az) kaldıysa "yaklaşıyor" sayılır.
export const SKT_UYARI_GUN = 3;

// Türkiye saatine göre bugünün tarihi (YYYY-AA-GG).
export function bugunTR(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date());
}

// İki YYYY-AA-GG tarihi arasındaki gün farkı (b - a).
export function gunFarki(a: string, b: string): number {
  const ms = Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10)) -
    Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10));
  return Math.round(ms / 86_400_000);
}

export type SktDurumu = { tur: "yok" | "gecti" | "yakin" | "normal"; metin: string; gun?: number };

export function sktDurumu(skt: string | null, bugun: string): SktDurumu {
  if (!skt) return { tur: "yok", metin: "" };
  const gun = gunFarki(bugun, skt);
  if (gun < 0) return { tur: "gecti", metin: `SKT ${-gun} gün geçti`, gun };
  if (gun === 0) return { tur: "yakin", metin: "SKT bugün", gun };
  if (gun === 1) return { tur: "yakin", metin: "SKT yarın", gun };
  if (gun <= SKT_UYARI_GUN) return { tur: "yakin", metin: `SKT ${gun} gün`, gun };
  return { tur: "normal", metin: `SKT ${tarihKisa(skt)}`, gun };
}

export function tarihKisa(tarih: string): string {
  const [y, a, g] = tarih.split("-");
  return `${g}.${a}.${y}`;
}

// 1, 1.5, 0.25 gibi miktarları Türkçe biçimde gösterir.
export function miktarMetni(miktar: number, birim: string): string {
  const sayi = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 }).format(miktar);
  const b = BIRIMLER.find((x) => x.kod === birim)?.ad ?? birim;
  return `${sayi} ${b}`;
}

// Birime göre +/− butonlarının adım miktarı.
export function adimMiktari(birim: string): number {
  return birim === "g" || birim === "ml" ? 100 : 1;
}
