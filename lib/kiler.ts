import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { getAileliOturum } from "@/lib/aile";
import { bugunTR, gunFarki, SKT_UYARI_GUN } from "@/lib/kiler-sabitler";

// Kiler veri okuma katmanı. Her fonksiyon önce oturum + aile kontrolü yapar;
// hangi satırların görüneceğini veritabanındaki RLS kuralları belirler.

export type KilerUrunu = {
  id: string;
  name: string;
  brand: string | null;
  barcode: string | null;
  category: string;
  unit: string;
  minQuantity: number;
  isMedicine: boolean;
  imageUrl: string | null;
  note: string | null;
  quantity: number;
  nextExpiry: string | null;
};

export type StokPartisi = {
  id: string;
  quantity: number;
  expiresOn: string | null;
  createdAt: string;
};

type OverviewRow = {
  id: string;
  name: string;
  brand: string | null;
  barcode: string | null;
  category: string;
  unit: string;
  min_quantity: number | string;
  is_medicine: boolean;
  image_url: string | null;
  note: string | null;
  quantity: number | string;
  next_expiry: string | null;
};

function donustur(r: OverviewRow): KilerUrunu {
  return {
    id: r.id,
    name: r.name,
    brand: r.brand,
    barcode: r.barcode,
    category: r.category,
    unit: r.unit,
    minQuantity: Number(r.min_quantity),
    isMedicine: r.is_medicine,
    imageUrl: r.image_url,
    note: r.note,
    quantity: Number(r.quantity),
    nextExpiry: r.next_expiry,
  };
}

const ALANLAR =
  "id, name, brand, barcode, category, unit, min_quantity, is_medicine, image_url, note, quantity, next_expiry";

// Aynı istek içinde birden çok kart çağırsa da veritabanına bir kez gider.
export const getKilerUrunleri = cache(kilerUrunleriniOku);

async function kilerUrunleriniOku(): Promise<KilerUrunu[]> {
  await getAileliOturum();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pantry_overview")
    .select(ALANLAR)
    .order("name", { ascending: true });
  if (error) throw new Error(`Kiler okunamadı: ${error.message}`);
  return (data as OverviewRow[]).map(donustur);
}

export async function getKilerUrunu(
  id: string,
): Promise<{ urun: KilerUrunu; partiler: StokPartisi[] } | null> {
  await getAileliOturum();
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();

  const [{ data: urun, error }, { data: partiler, error: hata2 }] = await Promise.all([
    supabase.from("pantry_overview").select(ALANLAR).eq("id", id).maybeSingle(),
    supabase
      .from("pantry_batches")
      .select("id, quantity, expires_on, created_at")
      .eq("product_id", id)
      .order("expires_on", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: true }),
  ]);
  if (error) throw new Error(`Ürün okunamadı: ${error.message}`);
  if (hata2) throw new Error(`Stok okunamadı: ${hata2.message}`);
  if (!urun) return null;

  return {
    urun: donustur(urun as OverviewRow),
    partiler: (partiler ?? []).map((p) => ({
      id: p.id as string,
      quantity: Number(p.quantity),
      expiresOn: p.expires_on as string | null,
      createdAt: p.created_at as string,
    })),
  };
}

export type FiyatKaydi = { id: string; price: number; store: string | null; recordedOn: string };

export async function getFiyatGecmisi(urunId: string): Promise<FiyatKaydi[]> {
  await getAileliOturum();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("price_records")
    .select("id, price, store, recorded_on")
    .eq("product_id", urunId)
    .order("recorded_on", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) throw new Error(`Fiyatlar okunamadı: ${error.message}`);
  return (data ?? []).map((r) => ({
    id: r.id as string,
    price: Number(r.price),
    store: (r.store as string | null) ?? null,
    recordedOn: r.recorded_on as string,
  }));
}

export type KilerOzeti = {
  bugun: string;
  sktYaklasan: KilerUrunu[];
  azalan: KilerUrunu[];
  toplamUrun: number;
};

// Ana sayfa için: SKT'si geçmiş/yaklaşan ve azalan ürünler.
export async function getKilerOzeti(): Promise<KilerOzeti> {
  const urunler = await getKilerUrunleri();
  const bugun = bugunTR();
  const sktYaklasan = urunler
    .filter((u) => u.quantity > 0 && u.nextExpiry && gunFarki(bugun, u.nextExpiry) <= SKT_UYARI_GUN)
    .sort((a, b) => (a.nextExpiry! < b.nextExpiry! ? -1 : 1));
  const azalan = urunler.filter((u) => u.minQuantity > 0 && u.quantity <= u.minQuantity);
  return { bugun, sktYaklasan, azalan, toplamUrun: urunler.length };
}
