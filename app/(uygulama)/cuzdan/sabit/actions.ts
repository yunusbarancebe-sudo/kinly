"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { GELIR_KATEGORILERI, GIDER_KATEGORILERI, tl, tutarCoz } from "@/lib/cuzdan-sabitler";
import { aileyeBildir, benimAdim } from "@/lib/aile-bildirim";
import { bugunTR } from "@/lib/kiler-sabitler";
import { vadeTarihi } from "@/lib/sabit";

async function istemci() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) redirect("/giris");
  return supabase;
}

export type SabitFormDurumu = { hata?: string; tamam?: boolean };

export async function sabitKaydet(_o: SabitFormDurumu, fd: FormData): Promise<SabitFormDurumu> {
  const supabase = await istemci();
  const id = String(fd.get("id") ?? "");
  const kind = fd.get("tur") === "income" ? "income" : "expense";
  const name = String(fd.get("ad") ?? "").trim().slice(0, 60);
  const amount = tutarCoz(String(fd.get("tutar") ?? ""));
  const gun = Number(fd.get("gun"));
  const kat = String(fd.get("kategori") ?? "");
  const liste = kind === "income" ? GELIR_KATEGORILERI : GIDER_KATEGORILERI;

  if (!name) return { hata: "Adını yaz (ör. Kira, Netflix, Maaş)." };
  if (!amount) return { hata: "Geçerli bir tutar yaz." };
  if (!Number.isInteger(gun) || gun < 1 || gun > 31) return { hata: "Ayın kaçında? 1-31 arası bir gün seç." };

  const veri = {
    kind,
    name,
    amount,
    day_of_month: gun,
    category: liste.some((k) => k.kod === kat) ? kat : liste[0].kod,
    is_subscription: kind === "expense" && fd.get("abonelik") === "on",
    active: fd.get("aktif") !== "off",
    note: String(fd.get("not") ?? "").trim().slice(0, 200) || null,
  };
  const { error } = id
    ? await supabase.from("recurring_items").update(veri).eq("id", id)
    : await supabase.from("recurring_items").insert(veri);
  if (error) return { hata: "Kaydedilemedi. Tekrar dene." };
  refresh();
  return { tamam: true };
}

export async function sabitSil(id: string) {
  const supabase = await istemci();
  await supabase.from("recurring_items").delete().eq("id", id);
  refresh();
}

// Bu ay için "ödendi/alındı" kaydı oluşturur (Cüzdan'a işlem olarak düşer).
export async function odendiIsaretle(id: string) {
  const supabase = await istemci();
  const { data: k } = await supabase
    .from("recurring_items")
    .select("id, kind, name, amount, category, day_of_month")
    .eq("id", id)
    .maybeSingle();
  if (!k) return;
  const bugun = bugunTR();
  const vade = vadeTarihi(bugun.slice(0, 7), Number(k.day_of_month));
  await supabase.from("transactions").insert({
    kind: k.kind,
    amount: k.amount,
    category: k.category,
    occurred_on: vade < bugun ? vade : bugun,
    note: k.name,
    recurring_id: k.id,
  });
  const ad = await benimAdim();
  const gelir = k.kind === "income";
  await aileyeBildir(
    "odeme",
    gelir ? `💼 ${ad}: ${k.name} alındı` : `📅 ${ad}: ${k.name} ödendi`,
    tl(Number(k.amount)),
    "/cuzdan/sabit",
  );
  refresh();
}

export async function odemeyiGeriAl(islemId: string) {
  const supabase = await istemci();
  await supabase.from("transactions").delete().eq("id", islemId).not("recurring_id", "is", null);
  refresh();
}
