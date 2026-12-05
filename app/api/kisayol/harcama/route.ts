import { createClient } from "@supabase/supabase-js";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "@/lib/supabase/env";
import { harcamalariAyikla } from "@/lib/harcama-ayikla";
import { bugunTR } from "@/lib/kiler-sabitler";
import { tl } from "@/lib/cuzdan-sabitler";

// Banka bildirimi / Siri → "Bekleyen harcamalar". Giriş gerektirmez, kişisel anahtarla çalışır.
// POST /api/kisayol/harcama  Header: Authorization: Bearer <anahtar>
// Gövde: {"metin": "<bildirimden okunan yazı>"} ya da {"metin": "250 Migros"}, kaynak isteğe bağlı: {"kaynak": "siri"}
export async function POST(istek: Request) {
  const anahtar = istek.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim() ?? "";
  let metin = "";
  let kaynak = "bildirim";
  try {
    const tur = istek.headers.get("content-type") ?? "";
    // Kısayoldaki alan adı yanlış yazılsa bile ("Metin", boş vb.) tüm yazı değerleri birleştirilir.
    let alanlar: Record<string, unknown> | null = null;
    if (tur.includes("application/json")) {
      const govde: unknown = await istek.json();
      if (typeof govde === "string") metin = govde;
      else if (govde && typeof govde === "object") alanlar = govde as Record<string, unknown>;
    } else if (tur.includes("form")) {
      alanlar = Object.fromEntries((await istek.formData()).entries());
    } else {
      metin = await istek.text();
    }
    if (alanlar) {
      for (const [ad, deger] of Object.entries(alanlar)) {
        if (ad.toLowerCase() === "kaynak") {
          if (String(deger).toLowerCase() === "siri") kaynak = "siri";
        } else if (typeof deger === "string" || typeof deger === "number") {
          metin += `${metin ? "\n" : ""}${deger}`;
        }
      }
    }
  } catch {
    return metinYanit("İstek okunamadı.", 400);
  }
  metin = metin.slice(0, 5000);

  if (!anahtar) return metinYanit("Anahtar eksik. Kısayolu kinly Ayarlar'daki talimatla kur.", 401);
  const harcamalar = harcamalariAyikla(metin, bugunTR());
  if (harcamalar.length === 0) {
    // Teşhis için okunan yazının başını geri göster (kart no'su vb. gizlenir).
    const ozet = metin
      .replace(/\s+/g, " ")
      .replace(/\d{6,}/g, "…")
      .trim()
      .slice(0, 160);
    return metinYanit(
      ozet
        ? `Harcama bulunamadı. Okunan yazı: "${ozet}"`
        : "Harcama bulunamadı: Kinly'ye hiç yazı gelmedi. Kısayolda İstek Gövdesi'ndeki 'metin' alanına 'Ayıklanan Metin' seçili mi?",
      200,
    );
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const eklenen: string[] = [];
  let zaten = 0;
  for (const h of harcamalar) {
    const { data, error } = await supabase.rpc("pending_add_by_token", {
      p_token: anahtar,
      p_amount: h.tutar,
      p_merchant: h.yer,
      p_occurred_on: h.tarih,
      p_category: h.kategori,
      p_source: kaynak,
      p_raw: kaynak === "siri" ? metin.slice(0, 200) : null,
    });
    if (error) {
      const anahtarHatasi = error.message.includes("anahtar");
      return metinYanit(
        anahtarHatasi ? "Anahtar geçersiz. kinly Ayarlar'dan yeni anahtar oluştur." : "Eklenemedi.",
        anahtarHatasi ? 401 : 500,
      );
    }
    if (data === "zaten") zaten++;
    else eklenen.push(`${h.yer || "Harcama"} ${tl(h.tutar)}`);
  }

  if (eklenen.length === 0) return metinYanit("Bu harcama zaten bekleyenlerde ✓", 200);
  return metinYanit(
    `kinly'ye eklendi: ${eklenen.join(", ")}${zaten ? ` (${zaten} tanesi zaten vardı)` : ""}`,
    200,
  );
}

function metinYanit(metin: string, durum: number) {
  return new Response(metin, {
    status: durum,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}
