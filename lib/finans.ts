import { createClient } from "@/lib/supabase/server";
import { getAileliOturum } from "@/lib/aile";
import { bugunTR, gunFarki } from "@/lib/kiler-sabitler";

// Birikim hedefleri, kredi kartları/taksitler ve garantiler için okuma katmanı.

// ---------- Hedefler ----------
export type Hedef = {
  id: string;
  name: string;
  emoji: string;
  target: number;
  targetDate: string | null;
  archived: boolean;
  saved: number;
  aylikGereken: number | null; // hedef tarihine yetişmek için ayda ne kadar
};

export async function getHedefler(): Promise<Hedef[]> {
  await getAileliOturum();
  const supabase = await createClient();
  const [g, c] = await Promise.all([
    supabase.from("savings_goals").select("id, name, emoji, target_amount, target_date, archived, created_at").order("created_at"),
    supabase.from("savings_contributions").select("goal_id, amount"),
  ]);
  if (g.error) throw new Error(`Hedefler okunamadı: ${g.error.message}`);
  const toplam = new Map<string, number>();
  for (const r of c.data ?? []) toplam.set(r.goal_id as string, (toplam.get(r.goal_id as string) ?? 0) + Number(r.amount));
  const bugun = bugunTR();

  return (g.data ?? []).map((r) => {
    const target = Number(r.target_amount);
    const saved = Math.round((toplam.get(r.id as string) ?? 0) * 100) / 100;
    const td = r.target_date as string | null;
    let aylikGereken: number | null = null;
    if (td && saved < target) {
      const ay = Math.max(1, Math.ceil(gunFarki(bugun, td) / 30.44));
      aylikGereken = Math.ceil((target - saved) / ay);
    }
    return {
      id: r.id as string,
      name: r.name as string,
      emoji: r.emoji as string,
      target,
      targetDate: td,
      archived: r.archived as boolean,
      saved,
      aylikGereken,
    };
  });
}

// ---------- Kartlar ve taksitler ----------
export type Kart = {
  id: string;
  name: string;
  statementDay: number | null;
  dueDay: number | null;
  limit: number | null;
};

export type Taksit = {
  id: string;
  cardId: string | null;
  name: string;
  total: number;
  count: number;
  firstMonth: string; // YYYY-AA
  category: string;
  aylik: number;
  odenenSayi: number; // bu ay dahil kaç taksit ödendi/ödenecek
  kalanSayi: number;
  kalanTutar: number;
  buAyVar: boolean;
};

function ayFarki(a: string, b: string) {
  const [ay, am] = a.split("-").map(Number);
  const [by, bm] = b.split("-").map(Number);
  return (by - ay) * 12 + (bm - am);
}

export async function getKartlarVeTaksitler(): Promise<{ kartlar: Kart[]; taksitler: Taksit[]; buAy: string }> {
  await getAileliOturum();
  const supabase = await createClient();
  const [k, t] = await Promise.all([
    supabase.from("credit_cards").select("id, name, statement_day, due_day, card_limit").order("created_at"),
    supabase
      .from("installments")
      .select("id, card_id, name, total_amount, installment_count, first_month, category")
      .order("first_month", { ascending: false }),
  ]);
  if (k.error) throw new Error(`Kartlar okunamadı: ${k.error.message}`);
  if (t.error) throw new Error(`Taksitler okunamadı: ${t.error.message}`);
  const buAy = bugunTR().slice(0, 7);

  const taksitler = (t.data ?? []).map((r): Taksit => {
    const total = Number(r.total_amount);
    const count = Number(r.installment_count);
    const firstMonth = (r.first_month as string).slice(0, 7);
    const aylik = Math.round((total / count) * 100) / 100;
    const gecen = ayFarki(firstMonth, buAy) + 1; // bu ay dahil
    const odenenSayi = Math.max(0, Math.min(count, gecen));
    const kalanSayi = count - odenenSayi;
    return {
      id: r.id as string,
      cardId: (r.card_id as string | null) ?? null,
      name: r.name as string,
      total,
      count,
      firstMonth,
      category: r.category as string,
      aylik,
      odenenSayi,
      kalanSayi,
      kalanTutar: Math.round(aylik * kalanSayi * 100) / 100,
      buAyVar: gecen >= 1 && gecen <= count,
    };
  });

  return {
    buAy,
    kartlar: (k.data ?? []).map((r) => ({
      id: r.id as string,
      name: r.name as string,
      statementDay: r.statement_day === null ? null : Number(r.statement_day),
      dueDay: r.due_day === null ? null : Number(r.due_day),
      limit: r.card_limit === null ? null : Number(r.card_limit),
    })),
    taksitler,
  };
}

// ---------- Garantiler ----------
export type Garanti = {
  id: string;
  productName: string;
  brand: string | null;
  store: string | null;
  purchaseDate: string;
  months: number;
  price: number | null;
  serialNo: string | null;
  note: string | null;
  bitis: string;
  kalanGun: number;
};

export function garantiBitisi(alis: string, ay: number) {
  const [y, m, d] = alis.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1 + ay, d));
  return t.toISOString().slice(0, 10);
}

export async function getGarantiler(): Promise<Garanti[]> {
  await getAileliOturum();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("warranties")
    .select("id, product_name, brand, store, purchase_date, warranty_months, price, serial_no, note");
  if (error) throw new Error(`Garantiler okunamadı: ${error.message}`);
  const bugun = bugunTR();
  return (data ?? [])
    .map((r) => {
      const bitis = garantiBitisi(r.purchase_date as string, Number(r.warranty_months));
      return {
        id: r.id as string,
        productName: r.product_name as string,
        brand: (r.brand as string | null) ?? null,
        store: (r.store as string | null) ?? null,
        purchaseDate: r.purchase_date as string,
        months: Number(r.warranty_months),
        price: r.price === null ? null : Number(r.price),
        serialNo: (r.serial_no as string | null) ?? null,
        note: (r.note as string | null) ?? null,
        bitis,
        kalanGun: gunFarki(bugun, bitis),
      };
    })
    .sort((a, b) => a.kalanGun - b.kalanGun);
}
