import { createClient } from "@/lib/supabase/server";
import { getAileliOturum } from "@/lib/aile";
import { ayKaydir, donemAraligi, tarihinDonemi } from "@/lib/cuzdan-sabitler";
import { bugunTR, gunFarki } from "@/lib/kiler-sabitler";

export type AylikToplam = { ay: string; gelir: number; gider: number };
export type KategoriKarsilastirma = { kod: string; buAy: number; gecenAy: number };
export type IsrafKalemi = { ad: string; miktar: number; tahminiTutar: number | null; adet: number };

export type Analiz = {
  buAy: string;
  aylar: AylikToplam[]; // eskiden yeniye, 6 ay
  kategoriler: KategoriKarsilastirma[];
  gunlukOrtalama: number; // bu ay gider / geçen gün
  israf: { kalemler: IsrafKalemi[]; toplamTutar: number; tutarBilinmeyen: number };
};

export async function getAnaliz(): Promise<Analiz> {
  const { aile } = await getAileliOturum();
  const donemGunu = aile.donemGunu;
  const supabase = await createClient();
  const bugun = bugunTR();
  const buAy = tarihinDonemi(bugun, donemGunu);
  const ilkAy = ayKaydir(buAy, -5);
  const buDonemBaslangic = donemAraligi(buAy, donemGunu).baslangic;
  const otuzGunOnce = new Date(Date.parse(`${bugun}T00:00:00Z`) - 30 * 86_400_000).toISOString().slice(0, 10);

  const [t, m, p] = await Promise.all([
    supabase
      .from("transactions")
      .select("kind, amount, category, occurred_on")
      .gte("occurred_on", donemAraligi(ilkAy, donemGunu).baslangic)
      .lt("occurred_on", donemAraligi(buAy, donemGunu).bitis),
    supabase
      .from("pantry_movements")
      .select("product_id, product_name, delta, created_at")
      .eq("reason", "waste")
      .gte("created_at", `${otuzGunOnce}T00:00:00Z`),
    supabase.from("price_records").select("product_id, price, recorded_on").order("recorded_on", { ascending: false }),
  ]);
  if (t.error) throw new Error(`Analiz okunamadı: ${t.error.message}`);

  const aylar: AylikToplam[] = Array.from({ length: 6 }, (_, i) => ({ ay: ayKaydir(ilkAy, i), gelir: 0, gider: 0 }));
  const gecenAy = ayKaydir(buAy, -1);
  const kat = new Map<string, KategoriKarsilastirma>();
  for (const r of t.data ?? []) {
    const ay = tarihinDonemi(r.occurred_on as string, donemGunu);
    const a = aylar.find((x) => x.ay === ay);
    const tutar = Number(r.amount);
    if (!a) continue;
    if (r.kind === "income") a.gelir += tutar;
    else {
      a.gider += tutar;
      if (ay === buAy || ay === gecenAy) {
        const k = kat.get(r.category as string) ?? { kod: r.category as string, buAy: 0, gecenAy: 0 };
        if (ay === buAy) k.buAy += tutar;
        else k.gecenAy += tutar;
        kat.set(k.kod, k);
      }
    }
  }

  // İsraf: son 30 günde "attım/bozuldu" olarak düşülen ürünler; son bilinen fiyatla tahmini tutar.
  const sonFiyat = new Map<string, number>();
  for (const r of p.data ?? []) {
    if (r.product_id && !sonFiyat.has(r.product_id as string)) sonFiyat.set(r.product_id as string, Number(r.price));
  }
  const israfMap = new Map<string, IsrafKalemi>();
  let tutarBilinmeyen = 0;
  for (const r of m.data ?? []) {
    const ad = r.product_name as string;
    const miktar = -Number(r.delta);
    const fiyat = r.product_id ? sonFiyat.get(r.product_id as string) : undefined;
    const k = israfMap.get(ad) ?? { ad, miktar: 0, tahminiTutar: null, adet: 0 };
    k.miktar += miktar;
    k.adet += 1;
    if (fiyat !== undefined) k.tahminiTutar = (k.tahminiTutar ?? 0) + fiyat * miktar;
    else tutarBilinmeyen += 1;
    israfMap.set(ad, k);
  }
  const israfKalemleri = [...israfMap.values()].sort((a, b) => (b.tahminiTutar ?? 0) - (a.tahminiTutar ?? 0) || b.adet - a.adet);

  const buAyGider = aylar[aylar.length - 1].gider;
  const gecenGun = gunFarki(buDonemBaslangic, bugun) + 1;

  return {
    buAy,
    aylar: aylar.map((a) => ({ ...a, gelir: Math.round(a.gelir), gider: Math.round(a.gider) })),
    kategoriler: [...kat.values()].sort((a, b) => b.buAy - a.buAy),
    gunlukOrtalama: Math.round(buAyGider / gecenGun),
    israf: {
      kalemler: israfKalemleri,
      toplamTutar: Math.round(israfKalemleri.reduce((s, k) => s + (k.tahminiTutar ?? 0), 0)),
      tutarBilinmeyen,
    },
  };
}
