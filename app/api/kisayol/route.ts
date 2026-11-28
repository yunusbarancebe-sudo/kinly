import { createClient } from "@supabase/supabase-js";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "@/lib/supabase/env";

// Siri / Kısayollar uç noktası: giriş gerektirmez, kişisel anahtarla çalışır.
// POST /api/kisayol  Header: Authorization: Bearer <anahtar>  Gövde: {"metin": "süt ve ekmek"}
// "ve" ya da virgülle ayrılmış birden çok ürün eklenebilir.
export async function POST(istek: Request) {
  const anahtar = istek.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim() ?? "";
  let metin = "";
  try {
    const tur = istek.headers.get("content-type") ?? "";
    if (tur.includes("application/json")) {
      const govde = (await istek.json()) as { metin?: unknown; text?: unknown };
      metin = String(govde.metin ?? govde.text ?? "");
    } else {
      metin = (await istek.text()).slice(0, 500);
    }
  } catch {
    return metinYanit("İstek okunamadı.", 400);
  }

  const urunler = metin
    .split(/,|\s+ve\s+|\n/i)
    .map((s) => s.trim().replace(/[.!?]+$/, ""))
    .filter(Boolean)
    .slice(0, 10);
  if (!anahtar) return metinYanit("Anahtar eksik. Kısayolu kinly Ayarlar'daki talimatla kur.", 401);
  if (urunler.length === 0) return metinYanit("Ne ekleneceğini anlayamadım.", 400);

  const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const eklenen: string[] = [];
  for (const u of urunler) {
    const { data, error } = await supabase.rpc("shopping_add_by_token", { p_token: anahtar, p_text: u });
    if (error) {
      return metinYanit(
        error.message.includes("anahtar") ? "Anahtar geçersiz. kinly Ayarlar'dan yeni anahtar oluştur." : "Eklenemedi.",
        error.message.includes("anahtar") ? 401 : 500,
      );
    }
    eklenen.push(String(data));
  }
  return metinYanit(`Listeye eklendi: ${eklenen.join(", ")}`, 200);
}

function metinYanit(metin: string, durum: number) {
  return new Response(metin, {
    status: durum,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}
