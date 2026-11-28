// Bir ürün linkinden başlık, görsel ve fiyatı okur (Open Graph / JSON-LD).
// Güvenlik: sadece http(s), yerel/özel ağ adreslerine istek atılmaz, 6 sn zaman aşımı, en fazla ~1,5 MB okunur.

export type LinkBilgisi = { baslik: string | null; gorsel: string | null; fiyat: number | null };

function ozelAdresMi(host: string) {
  const h = host.toLowerCase();
  if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local") || h.endsWith(".internal")) return true;
  if (/^\[?[0-9a-f:]+\]?$/i.test(h) && h.includes(":")) return true; // IPv6 literal
  const ip = h.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (ip) {
    const [a, b] = [Number(ip[1]), Number(ip[2])];
    return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || a >= 224;
  }
  return false;
}

export function linkGecerliMi(ham: string): URL | null {
  try {
    const u = new URL(ham.trim());
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    if (ozelAdresMi(u.hostname)) return null;
    return u;
  } catch {
    return null;
  }
}

function meta(html: string, ...adlar: string[]): string | null {
  for (const ad of adlar) {
    const r1 = new RegExp(`<meta[^>]+(?:property|name)=["']${ad}["'][^>]*content=["']([^"']+)["']`, "i");
    const r2 = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["']${ad}["']`, "i");
    const m = html.match(r1) ?? html.match(r2);
    if (m?.[1]) return m[1];
  }
  return null;
}

function htmlCoz(s: string) {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

function fiyatCoz(ham: string | null | undefined): number | null {
  if (!ham) return null;
  let s = String(ham).replace(/[^\d.,]/g, "");
  if (!s) return null;
  if (s.includes(",") && s.lastIndexOf(",") > s.lastIndexOf(".")) s = s.replace(/\./g, "").replace(",", ".");
  else s = s.replace(/,/g, "");
  const n = Number(s);
  return Number.isFinite(n) && n > 0 && n < 100_000_000 ? Math.round(n * 100) / 100 : null;
}

// Site bot engeli gösterdiyse gelen başlık işe yaramaz ("Just a moment", "Access Denied" vb.).
export function baslikGecerliMi(baslik: string | null, url: URL): baslik is string {
  if (!baslik) return false;
  const b = baslik.toLocaleLowerCase("tr");
  const site = url.hostname.replace(/^www\./, "").split(".")[0];
  if (/just a moment|access denied|attention required|robot|captcha|forbidden|erişim|güvenlik kontrol/.test(b)) return false;
  if (b.replace(/[^a-z0-9ğüşıöç]/g, "") === site) return false; // sadece "Trendyol" gibi
  return b.length >= 4;
}

// Linkin kendisinden ürün adı çıkarır: trendyol.com/marka/urun-adi-p-123 → "Urun adi"
export function linktenBaslik(url: URL): string | null {
  const parcalar = url.pathname.split("/").map((p) => {
    try {
      return decodeURIComponent(p);
    } catch {
      return p;
    }
  });
  const dp = parcalar.indexOf("dp"); // Amazon: /Urun-Adi/dp/ASIN
  const aday =
    dp > 0
      ? parcalar[dp - 1]
      : parcalar.filter((p) => p.includes("-")).sort((a, b) => b.length - a.length)[0];
  if (!aday) return null;
  const temiz = aday
    .replace(/\.(html?|aspx?)$/i, "")
    .replace(/-p(m)?-[A-Za-z0-9]+$/i, "") // Trendyol / Hepsiburada ürün kodu
    .replace(/-[A-Z0-9]{8,}$/, "")
    .replace(/[-_]+/g, " ")
    .trim();
  if (temiz.length < 4 || /^\d+$/.test(temiz)) return null;
  // Trendyol: /marka/urun-adi-p-123 → marka adını başa ekle
  const i = parcalar.indexOf(aday);
  const marka = url.hostname.includes("trendyol") && i > 1 ? parcalar[i - 1].replace(/[-_]+/g, " ") : "";
  const tam = marka && !temiz.toLocaleLowerCase("tr").startsWith(marka.toLocaleLowerCase("tr")) ? `${marka} ${temiz}` : temiz;
  return (tam.charAt(0).toLocaleUpperCase("tr") + tam.slice(1)).slice(0, 160);
}

export async function linkOnizle(url: URL): Promise<LinkBilgisi> {
  // Yönlendirmeleri elle izle: her adımda adres yeniden denetlenir (en fazla 4 adım).
  let adres = url;
  let yanit: Response | null = null;
  for (let adim = 0; adim < 5; adim++) {
    yanit = await fetch(adres, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; kinly/0.1; +family wishlist)",
        Accept: "text/html,application/xhtml+xml",
        "Accept-Language": "tr-TR,tr;q=0.9",
      },
      redirect: "manual",
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });
    const hedef = yanit.status >= 300 && yanit.status < 400 ? yanit.headers.get("location") : null;
    if (!hedef) break;
    const sonraki = linkGecerliMi(new URL(hedef, adres).toString());
    if (!sonraki) return { baslik: null, gorsel: null, fiyat: null };
    adres = sonraki;
    yanit = null;
  }
  if (!yanit || !yanit.ok || !yanit.body) return { baslik: null, gorsel: null, fiyat: null };

  const okuyucu = yanit.body.getReader();
  const parcalar: Uint8Array[] = [];
  let boyut = 0;
  while (boyut < 1_500_000) {
    const { done, value } = await okuyucu.read();
    if (done || !value) break;
    parcalar.push(value);
    boyut += value.length;
  }
  okuyucu.cancel().catch(() => {});
  const html = new TextDecoder("utf-8").decode(Buffer.concat(parcalar.map((p) => Buffer.from(p))));

  let baslik = meta(html, "og:title", "twitter:title") ?? html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1] ?? null;
  let gorsel = meta(html, "og:image", "og:image:secure_url", "twitter:image");
  let fiyat = fiyatCoz(meta(html, "product:price:amount", "og:price:amount", "twitter:data1"));

  // JSON-LD Product → offers.price
  if (!fiyat || !baslik || !gorsel) {
    for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
      try {
        const veri = JSON.parse(m[1]);
        const liste = (Array.isArray(veri) ? veri : veri["@graph"] ?? [veri]) as Record<string, unknown>[];
        const urun = liste.find((x) => String(x["@type"]).includes("Product"));
        if (!urun) continue;
        baslik ??= (urun.name as string) ?? null;
        const img = urun.image as unknown;
        gorsel ??= typeof img === "string" ? img : Array.isArray(img) ? (img[0] as string) : null;
        const teklif = (Array.isArray(urun.offers) ? urun.offers[0] : urun.offers) as Record<string, unknown> | undefined;
        fiyat ??= fiyatCoz((teklif?.price ?? teklif?.lowPrice) as string | undefined);
        break;
      } catch {
        // bozuk JSON-LD; geç
      }
    }
  }

  if (gorsel) {
    try {
      const g = new URL(htmlCoz(gorsel), adres);
      gorsel = g.protocol === "https:" ? g.toString() : null;
    } catch {
      gorsel = null;
    }
  }
  return {
    baslik: baslik ? htmlCoz(baslik).trim().slice(0, 160) : null,
    gorsel: gorsel ? gorsel.slice(0, 1000) : null,
    fiyat,
  };
}
