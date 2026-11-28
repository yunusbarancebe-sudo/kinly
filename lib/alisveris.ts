import { createClient } from "@/lib/supabase/server";
import { getAileliOturum } from "@/lib/aile";

// Alışveriş listesi veri okuma katmanı.

export type ListeKalemi = {
  id: string;
  name: string;
  quantity: number | null;
  unit: string | null;
  category: string;
  note: string | null;
  productId: string | null;
  checked: boolean;
  createdAt: string;
};

export type KilerOnerisi = { id: string; name: string };

export type AlisverisVerisi = {
  familyId: string;
  kalemler: ListeKalemi[];
  oneriler: KilerOnerisi[];
  azalanSayisi: number; // listede olmayan azalan kiler ürünü sayısı
};

export async function getAlisverisVerisi(): Promise<AlisverisVerisi> {
  const { aile } = await getAileliOturum();
  const supabase = await createClient();

  const [liste, kiler] = await Promise.all([
    supabase
      .from("shopping_items")
      .select("id, name, quantity, unit, category, note, product_id, checked, created_at")
      .order("created_at", { ascending: true }),
    supabase.from("pantry_overview").select("id, name, quantity, min_quantity").order("name"),
  ]);
  if (liste.error) throw new Error(`Liste okunamadı: ${liste.error.message}`);
  if (kiler.error) throw new Error(`Kiler okunamadı: ${kiler.error.message}`);

  const kalemler: ListeKalemi[] = (liste.data ?? []).map((r) => ({
    id: r.id as string,
    name: r.name as string,
    quantity: r.quantity === null ? null : Number(r.quantity),
    unit: r.unit as string | null,
    category: r.category as string,
    note: r.note as string | null,
    productId: r.product_id as string | null,
    checked: r.checked as boolean,
    createdAt: r.created_at as string,
  }));

  const listedekiUrunler = new Set(kalemler.filter((k) => !k.checked && k.productId).map((k) => k.productId));
  const azalanSayisi = (kiler.data ?? []).filter(
    (u) =>
      Number(u.min_quantity) > 0 &&
      Number(u.quantity) <= Number(u.min_quantity) &&
      !listedekiUrunler.has(u.id as string),
  ).length;

  return {
    familyId: aile.id,
    kalemler,
    oneriler: (kiler.data ?? []).map((u) => ({ id: u.id as string, name: u.name as string })),
    azalanSayisi,
  };
}

// Ana sayfa için: listede alınmayı bekleyen ürün sayısı.
export async function getListeSayisi(): Promise<number> {
  await getAileliOturum();
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("shopping_items")
    .select("id", { count: "exact", head: true })
    .eq("checked", false);
  if (error) throw new Error(`Liste okunamadı: ${error.message}`);
  return count ?? 0;
}
