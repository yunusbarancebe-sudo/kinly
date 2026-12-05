// Banka bildirimi / sesli komut metninden harcama ayıklama (sunucu + tarayıcı).
// Enpara örneği:
// "Vadesiz TL hesabınıza bağlı 5318 ile biten Encard'ınızla 04/12/2026 tarihinde
//  105100000248567-Uber Eats Yemek ISTANBUL TR firmasında 420,00 TL tutarında harcama yapıldı."
// Ekran görüntüsünden okunan metinde satır kırılmaları ve birden çok bildirim olabilir.

export type AyiklananHarcama = {
  tutar: number;
  yer: string;
  tarih: string; // YYYY-AA-GG
  kategori: string | null;
};

const TUTAR = String.raw`(\d{1,3}(?:\.\d{3})+(?:,\s?\d{1,2})?|\d+(?:[.,]\s?\d{1,2})?)`;

function sayiyaCevir(ham: string): number | null {
  let s = ham.replace(/\s/g, "");
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/\.\d{3}$/.test(s) || (s.match(/\./g) ?? []).length > 1) s = s.replace(/\./g, "");
  const n = Number(s);
  return Number.isFinite(n) && n > 0 && n <= 100_000_000 ? Math.round(n * 100) / 100 : null;
}

function baslikHarfi(s: string): string {
  // Tamamı büyük harfse "MIGROS SANAL MARKET" → "Migros Sanal Market"
  if (s !== s.toUpperCase()) return s;
  return s
    .toLowerCase()
    .replace(/(^|\s)(\p{L})/gu, (_, bosluk: string, harf: string) => bosluk + harf.toUpperCase());
}

function yeriTemizle(ham: string): string {
  let s = ham.replace(/\s+/g, " ").trim();
  s = s.replace(/^[\d*]{4,}\s*-\s*/, ""); // baştaki üye işyeri numarası
  s = s.replace(/\s+\S+\s+TR$/u, ""); // sondaki şehir + "TR" ("ISTANBUL TR", "Diyarbakir TR", "34 TR")
  s = s.replace(/\s+TR$/, "");
  return baslikHarfi(s).slice(0, 80);
}

const KATEGORI_IPUCLARI: [RegExp, string][] = [
  [/yemek|uber\s*eats|yemeksepeti|getir\s*yemek|trendyol\s*(yemek|go)|restoran|restaurant|cafe|kafe|kahve|starbucks|burger|pizza|d[öo]ner|kebap|lokanta|simit|f[ıi]r[ıi]n|pastane/i, "yeme"],
  [/migros|a101|bim\b|[şs]ok\s*market|\b[şs]ok\b|carrefour|macro\s*center|metro\s*grossmarket|file\s*market|getir|market|bakkal|manav|kasap|gross/i, "market"],
  [/shell|opet|\bbp\b|petrol\s*ofisi|\bpo\b|total|aytemiz|akaryak[ıi]t|uber|bitaksi|taksi|mart[ıi]|istanbulkart|otopark|hgs|ogs|thy|pegasus|ajet|otob[üu]s|metro|vapur/i, "ulasim"],
  [/netflix|spotify|youtube|apple\.com|icloud|disney|exxen|blutv|amazon\s*prime|prime\s*video|google\s*(one|play)|chatgpt|openai|tod\b|gain/i, "abonelik"],
  [/turkcell|vodafone|t[üu]rk\s*telekom|t[üu]rknet|superonline|enerjisa|[ıi]gda[şs]|[ıi]sk[ıi]|ck\s*enerji|ba[şs]kent\s*do[ğg]algaz|elektrik|do[ğg]algaz|fatura/i, "fatura"],
  [/eczane|hastane|klinik|di[şs]\s*hekim|t[ıi]p\s*merkezi|optik/i, "saglik"],
  [/zara|lc\s*waikiki|lcw|h\s*&\s*m|mavi|koton|defacto|boyner|flo\b|nike|adidas|decathlon|giyim/i, "giyim"],
  [/ikea|ko[çc]ta[şs]|bauhaus|English\s*home|madame\s*coco|karaca|te[kc]nosa|media\s*markt|vatan|hepsiburada|trendyol|amazon|n11/i, "ev"],
  [/sinema|cinema|biletix|passo|tiyatro|konser|otel|hotel|tatil/i, "eglence"],
  [/kitap|k[ıi]rtasiye|okul|kurs|udemy|d&r/i, "egitim"],
  [/oyuncak|toyzz|bebek|mama/i, "cocuk"],
];

export function kategoriTahmin(yer: string): string | null {
  for (const [desen, kod] of KATEGORI_IPUCLARI) if (desen.test(yer)) return kod;
  return null;
}

// Metindeki tüm banka harcama bildirimlerini bulur (Enpara ve benzer kalıplar).
function bankaBildirimleri(metin: string, bugun: string): AyiklananHarcama[] {
  // NFKC: Enpara yazı tipindeki birleşik "ﬁ" harfini ("ﬁrmasında") normal "fi"ye çevirir.
  const duz = metin
    .normalize("NFKC")
    .replace(/[​-‍﻿]/g, "")
    .replace(/\s+/g, " ");
  const sonuc: AyiklananHarcama[] = [];
  // Her bildirim "... firmasında X TL tutarında harcama yapıldı" ile biter.
  // Ekrandan okunan yazıda harf hataları olabilir ("firmasinda", "TI", "tutarmda"), bu yüzden esnek.
  const desen = new RegExp(
    String.raw`([^]*?)\s*\S{0,3}rmas\S{0,5}\s*${TUTAR}\s*T\s?[LlI1|]\s*tuta\S*\s*harcam`,
    "giu",
  );
  for (const m of duz.matchAll(desen)) {
    const tutar = sayiyaCevir(m[2]);
    if (!tutar) continue;
    const parca = m[1];
    // Bu bildirime ait son "GG/AA/YYYY tarihinde" ifadesi; yer ondan sonrası.
    const tarihler = [...parca.matchAll(/(\d{2})\s?[/.Il1|]\s?(\d{2})\s?[/.Il1|]\s?(\d{4})\s*tar[ıi]h\S*/gi)];
    const son = tarihler.at(-1);
    let yerHam: string;
    let tarih = bugun;
    if (son && son.index !== undefined) {
      yerHam = parca.slice(son.index + son[0].length);
      const aday = `${son[3]}-${son[2]}-${son[1]}`;
      if (!Number.isNaN(Date.parse(`${aday}T12:00:00Z`))) tarih = aday;
    } else {
      yerHam = parca.split(/[.!]\s/).pop() ?? parca;
    }
    const yer = yeriTemizle(yerHam);
    sonuc.push({ tutar, yer, tarih, kategori: kategoriTahmin(yer) });
  }
  return sonuc;
}

// Sesli/serbest metin: "250 Migros", "Migros 250,50", "420 lira yemek".
function serbestMetin(metin: string, bugun: string): AyiklananHarcama | null {
  const s = metin.replace(/\s+/g, " ").trim();
  const m = s.match(new RegExp(String.raw`(?:^|\s)${TUTAR}(?:\s*(?:tl|lira|₺))?(?=\s|$)`, "iu"));
  if (!m) return null;
  const tutar = sayiyaCevir(m[1]);
  if (!tutar) return null;
  const yer = baslikHarfi(
    s
      .replace(m[0], " ")
      .replace(/\b(tl|lira|₺|harcama|harcad[ıi]m|ödedim)\b/giu, " ")
      .replace(/\s+/g, " ")
      .trim(),
  ).slice(0, 80);
  return { tutar, yer, tarih: bugun, kategori: kategoriTahmin(yer) };
}

export function harcamalariAyikla(ham: string, bugun: string): AyiklananHarcama[] {
  const metin = ham.normalize("NFKC");
  if (!metin.trim()) return [];
  const banka = bankaBildirimleri(metin, bugun);
  if (banka.length) return banka.slice(0, 10);
  // Banka kalıbı yoksa ve metin kısa ise sesli komut say.
  if (metin.length <= 120) {
    const tek = serbestMetin(metin, bugun);
    return tek ? [tek] : [];
  }
  return [];
}
