"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { aileyeBildir, benimAdim } from "@/lib/aile-bildirim";

async function aileliIstemci() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) redirect("/giris");
  return { supabase, uid: data.claims.sub as string };
}

const BIRIM_ESLESME: Record<string, string> = {
  kg: "kg", kilo: "kg",
  g: "g", gr: "g", gram: "g",
  l: "lt", lt: "lt", litre: "lt",
  ml: "ml",
  adet: "adet", tane: "adet",
  paket: "paket", pk: "paket",
};

// "2 kg elma", "elma 2", "1,5 lt süt", "süt" gibi yazımları ayrıştırır.
function ayristir(ham: string): { ad: string; miktar: number | null; birim: string | null } {
  const metin = ham.trim().replace(/\s+/g, " ");
  const birimDeseni = "(kg|kilo|gr|gram|g|lt|litre|l|ml|adet|tane|paket|pk)";
  const bas = metin.match(new RegExp(`^(\\d+(?:[.,]\\d+)?)\\s*${birimDeseni}?\\.?\\s+(.+)$`, "i"));
  const son = metin.match(new RegExp(`^(.+?)\\s+(\\d+(?:[.,]\\d+)?)\\s*${birimDeseni}?\\.?$`, "i"));
  const eslesme = bas
    ? { sayi: bas[1], birim: bas[2], ad: bas[3] }
    : son
      ? { sayi: son[2], birim: son[3], ad: son[1] }
      : null;
  if (!eslesme) return { ad: metin, miktar: null, birim: null };
  const miktar = Number(eslesme.sayi.replace(",", "."));
  return {
    ad: eslesme.ad.trim(),
    miktar: miktar > 0 ? miktar : null,
    birim: eslesme.birim ? BIRIM_ESLESME[eslesme.birim.toLowerCase()] ?? null : null,
  };
}

export type EkleDurumu = { hata?: string };

export async function listeyeEkle(_o: EkleDurumu, formData: FormData): Promise<EkleDurumu> {
  const { supabase } = await aileliIstemci();
  const ham = String(formData.get("metin") ?? "").slice(0, 120);
  const { ad, miktar, birim } = ayristir(ham);
  if (!ad) return { hata: "Ne lazım olduğunu yaz." };

  // Kilerde aynı adla bir ürün varsa listeyle bağla (alışveriş bitince stoka eklensin).
  const { data: urunler } = await supabase.from("pantry_products").select("id, name, unit, category");
  const kucuk = ad.toLocaleLowerCase("tr");
  const urun = (urunler ?? []).find((u) => (u.name as string).toLocaleLowerCase("tr") === kucuk);

  const { error } = await supabase.from("shopping_items").insert({
    name: (urun?.name as string | undefined) ?? ad.slice(0, 80),
    quantity: miktar,
    unit: birim ?? (miktar && urun ? (urun.unit as string) : null),
    category: (urun?.category as string | undefined) ?? "diger",
    product_id: (urun?.id as string | undefined) ?? null,
  });
  if (error) return { hata: "Eklenemedi. Tekrar dene." };
  refresh();
  return {};
}

// Tarif sayfasından: eksik malzemeleri toplu ekler (listede alınmamış olarak varsa atlar).
export async function eksikleriEkle(adlar: string[]): Promise<number> {
  const { supabase } = await aileliIstemci();
  const temiz = [...new Set(adlar.map((a) => String(a).trim().slice(0, 80)).filter(Boolean))].slice(0, 20);
  if (!temiz.length) return 0;
  const { data: mevcut } = await supabase.from("shopping_items").select("name").eq("checked", false);
  const var_ = new Set((mevcut ?? []).map((r) => (r.name as string).toLocaleLowerCase("tr")));
  const yeni = temiz.filter((a) => !var_.has(a.toLocaleLowerCase("tr")));
  if (yeni.length) await supabase.from("shopping_items").insert(yeni.map((name) => ({ name })));
  refresh();
  return yeni.length;
}

export async function isaretle(id: string, alindi: boolean) {
  const { supabase, uid } = await aileliIstemci();
  await supabase
    .from("shopping_items")
    .update({
      checked: alindi,
      checked_by: alindi ? uid : null,
      checked_at: alindi ? new Date().toISOString() : null,
    })
    .eq("id", id);
  refresh();
}

export async function kalemSil(id: string) {
  const { supabase } = await aileliIstemci();
  await supabase.from("shopping_items").delete().eq("id", id);
  refresh();
}

export async function kilerdenListeyeEkle(urunId: string): Promise<string | null> {
  const { supabase } = await aileliIstemci();
  const { error } = await supabase.rpc("shopping_add_from_pantry", { p_product: urunId });
  refresh();
  return error ? (error.code === "P0001" ? error.message : "Listeye eklenemedi.") : null;
}

export async function azalanlariEkle(): Promise<{ eklenen: number; hata?: string }> {
  const { supabase } = await aileliIstemci();
  const { data, error } = await supabase.rpc("shopping_add_low_stock");
  refresh();
  if (error) return { eklenen: 0, hata: "Eklenemedi. Tekrar dene." };
  return { eklenen: Number(data ?? 0) };
}

export async function alisverisiBitir(): Promise<{ kilere: number; hata?: string }> {
  const { supabase } = await aileliIstemci();
  const { data, error } = await supabase.rpc("shopping_complete");
  if (error) {
    refresh();
    return { kilere: 0, hata: "Tamamlanamadı. Tekrar dene." };
  }
  const kilere = Number(data ?? 0);
  const ad = await benimAdim();
  await aileyeBildir(
    "alisveris",
    `🛒 ${ad} alışverişi bitirdi`,
    kilere > 0 ? `${kilere} ürün kilere eklendi` : undefined,
    "/kiler",
  );
  refresh();
  return { kilere };
}
