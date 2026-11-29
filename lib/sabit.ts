import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { getAileliOturum } from "@/lib/aile";
import { ayKaydir } from "@/lib/cuzdan-sabitler";
import { bugunTR, gunFarki } from "@/lib/kiler-sabitler";

// Sabit giderler / abonelikler / düzenli gelirler.

export type SabitKalem = {
  id: string;
  kind: "income" | "expense";
  name: string;
  amount: number;
  category: string;
  dayOfMonth: number;
  isSubscription: boolean;
  active: boolean;
  note: string | null;
};

export type SabitDurum = SabitKalem & {
  vade: string; // bu ayki tarih (YYYY-AA-GG)
  odendi: boolean;
  islemId: string | null;
  durum: "odendi" | "gecikti" | "yaklasiyor" | "bekliyor";
  kalanGun: number;
};

function ayinGunSayisi(ay: string) {
  const [y, m] = ay.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export function vadeTarihi(ay: string, gun: number) {
  return `${ay}-${String(Math.min(gun, ayinGunSayisi(ay))).padStart(2, "0")}`;
}

export const getSabitDurumlari = cache(sabitDurumlariniOku);

async function sabitDurumlariniOku(): Promise<{ ay: string; bugun: string; kalemler: SabitDurum[] }> {
  await getAileliOturum();
  const supabase = await createClient();
  const bugun = bugunTR();
  const ay = bugun.slice(0, 7);

  const [k, t] = await Promise.all([
    supabase
      .from("recurring_items")
      .select("id, kind, name, amount, category, day_of_month, is_subscription, active, note")
      .order("day_of_month"),
    supabase
      .from("transactions")
      .select("id, recurring_id")
      .not("recurring_id", "is", null)
      .gte("occurred_on", `${ay}-01`)
      .lt("occurred_on", `${ayKaydir(ay, 1)}-01`),
  ]);
  if (k.error) throw new Error(`Sabit giderler okunamadı: ${k.error.message}`);
  if (t.error) throw new Error(`İşlemler okunamadı: ${t.error.message}`);

  const odenen = new Map((t.data ?? []).map((r) => [r.recurring_id as string, r.id as string]));
  const kalemler = (k.data ?? []).map((r): SabitDurum => {
    const vade = vadeTarihi(ay, Number(r.day_of_month));
    const islemId = odenen.get(r.id as string) ?? null;
    const kalanGun = gunFarki(bugun, vade);
    return {
      id: r.id as string,
      kind: r.kind as SabitKalem["kind"],
      name: r.name as string,
      amount: Number(r.amount),
      category: r.category as string,
      dayOfMonth: Number(r.day_of_month),
      isSubscription: r.is_subscription as boolean,
      active: r.active as boolean,
      note: (r.note as string | null) ?? null,
      vade,
      odendi: Boolean(islemId),
      islemId,
      kalanGun,
      durum: islemId ? "odendi" : kalanGun < 0 ? "gecikti" : kalanGun <= 5 ? "yaklasiyor" : "bekliyor",
    };
  });
  return { ay, bugun, kalemler };
}

// Ana sayfa: ödenmemiş, gecikmiş ya da 7 gün içinde vadesi gelen aktif giderler.
export async function getYaklasanOdemeler() {
  const { kalemler } = await getSabitDurumlari();
  return kalemler
    .filter((k) => k.active && k.kind === "expense" && !k.odendi && k.kalanGun <= 7)
    .sort((a, b) => a.kalanGun - b.kalanGun);
}
