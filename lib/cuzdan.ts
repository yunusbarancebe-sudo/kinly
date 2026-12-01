import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { getAileliOturum } from "@/lib/aile";
import { donemAraligi, tarihinDonemi } from "@/lib/cuzdan-sabitler";
import { bugunTR } from "@/lib/kiler-sabitler";

// Cüzdan veri okuma katmanı.

export type Islem = {
  id: string;
  kind: "income" | "expense";
  amount: number;
  category: string;
  occurredOn: string;
  paymentMethod: string | null;
  note: string | null;
  createdBy: string | null;
};

export type KategoriToplami = { kod: string; tutar: number; limit: number | null };

export type AyOzeti = {
  ay: string;
  gelir: number;
  gider: number;
  toplamLimit: number | null;
  kategoriler: KategoriToplami[]; // giderler, büyükten küçüğe
  islemler: Islem[]; // yeniden eskiye
  kisiler: Record<string, string>; // userId → görünen ad
};

function satirdanIslem(r: Record<string, unknown>): Islem {
  return {
    id: r.id as string,
    kind: r.kind as Islem["kind"],
    amount: Number(r.amount),
    category: r.category as string,
    occurredOn: r.occurred_on as string,
    paymentMethod: (r.payment_method as string | null) ?? null,
    note: (r.note as string | null) ?? null,
    createdBy: (r.created_by as string | null) ?? null,
  };
}

// Bugünün düştüğü cüzdan dönemi ("YYYY-AA") ve ailenin maaş günü.
export async function getBuDonem(): Promise<{ ay: string; gun: number }> {
  const { aile } = await getAileliOturum();
  return { ay: tarihinDonemi(bugunTR(), aile.donemGunu), gun: aile.donemGunu };
}

export const getButceler = cache(butceleriOku);

async function butceleriOku(): Promise<Record<string, number>> {
  await getAileliOturum();
  const supabase = await createClient();
  const { data, error } = await supabase.from("budgets").select("category, monthly_limit");
  if (error) throw new Error(`Bütçe okunamadı: ${error.message}`);
  return Object.fromEntries((data ?? []).map((b) => [b.category as string, Number(b.monthly_limit)]));
}

export async function getAyOzeti(ay: string): Promise<AyOzeti> {
  const { aile } = await getAileliOturum();
  const supabase = await createClient();
  const { baslangic, bitis } = donemAraligi(ay, aile.donemGunu);

  const [islemSonuc, butceler, uyeSonuc] = await Promise.all([
    supabase
      .from("transactions")
      .select("id, kind, amount, category, occurred_on, payment_method, note, created_by")
      .gte("occurred_on", baslangic)
      .lt("occurred_on", bitis)
      .order("occurred_on", { ascending: false })
      .order("created_at", { ascending: false }),
    getButceler(),
    supabase.from("family_members").select("user_id, profiles(display_name)").eq("family_id", aile.id),
  ]);
  if (islemSonuc.error) throw new Error(`İşlemler okunamadı: ${islemSonuc.error.message}`);

  const islemler = (islemSonuc.data ?? []).map(satirdanIslem);
  let gelir = 0;
  let gider = 0;
  const kategoriMap = new Map<string, number>();
  for (const i of islemler) {
    if (i.kind === "income") gelir += i.amount;
    else {
      gider += i.amount;
      kategoriMap.set(i.category, (kategoriMap.get(i.category) ?? 0) + i.amount);
    }
  }
  // Limiti olup harcaması olmayan kategoriler de görünsün.
  for (const kod of Object.keys(butceler)) {
    if (kod !== "toplam" && !kategoriMap.has(kod)) kategoriMap.set(kod, 0);
  }

  const kisiler: Record<string, string> = {};
  for (const u of uyeSonuc.data ?? []) {
    const p = u.profiles as unknown as { display_name: string | null } | null;
    kisiler[u.user_id as string] = p?.display_name ?? "Aile üyesi";
  }

  return {
    ay,
    gelir: Math.round(gelir * 100) / 100,
    gider: Math.round(gider * 100) / 100,
    toplamLimit: butceler.toplam ?? null,
    kategoriler: [...kategoriMap.entries()]
      .map(([kod, tutar]) => ({ kod, tutar: Math.round(tutar * 100) / 100, limit: butceler[kod] ?? null }))
      .sort((a, b) => b.tutar - a.tutar),
    islemler,
    kisiler,
  };
}

export async function getIslem(id: string): Promise<Islem | null> {
  await getAileliOturum();
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("transactions")
    .select("id, kind, amount, category, occurred_on, payment_method, note, created_by")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`İşlem okunamadı: ${error.message}`);
  return data ? satirdanIslem(data) : null;
}
