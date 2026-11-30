"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { GIDER_KATEGORILERI, tl, tutarCoz } from "@/lib/cuzdan-sabitler";
import { aileyeBildir, benimAdim } from "@/lib/aile-bildirim";

async function istemci() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) redirect("/giris");
  return supabase;
}

export type FinansDurumu = { hata?: string; tamam?: boolean };

const metin = (fd: FormData, ad: string, max: number) => String(fd.get(ad) ?? "").trim().slice(0, max);
const tarih = (fd: FormData, ad: string) => {
  const t = metin(fd, ad, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : null;
};
const gun = (fd: FormData, ad: string) => {
  const n = Number(fd.get(ad));
  return Number.isInteger(n) && n >= 1 && n <= 31 ? n : null;
};

async function kaydet(tablo: string, id: string, veri: Record<string, unknown>): Promise<FinansDurumu> {
  const supabase = await istemci();
  const { error } = id
    ? await supabase.from(tablo).update(veri).eq("id", id)
    : await supabase.from(tablo).insert(veri);
  if (error) return { hata: "Kaydedilemedi. Tekrar dene." };
  refresh();
  return { tamam: true };
}

export async function kayitSil(tablo: "savings_goals" | "credit_cards" | "installments" | "warranties", id: string) {
  const supabase = await istemci();
  await supabase.from(tablo).delete().eq("id", id);
  refresh();
}

// ---------- Hedefler ----------
export async function hedefKaydet(_o: FinansDurumu, fd: FormData): Promise<FinansDurumu> {
  const name = metin(fd, "ad", 60);
  const target = tutarCoz(metin(fd, "hedef", 20));
  if (!name) return { hata: "Hedefe bir ad ver (ör. Tatil, Araba)." };
  if (!target) return { hata: "Hedef tutarı yaz." };
  return kaydet("savings_goals", metin(fd, "id", 36), {
    name,
    target_amount: target,
    emoji: metin(fd, "emoji", 8) || "🎯",
    target_date: tarih(fd, "tarih"),
  });
}

export async function katkiEkle(_o: FinansDurumu, fd: FormData): Promise<FinansDurumu> {
  const supabase = await istemci();
  const goalId = metin(fd, "hedefId", 36);
  const tutar = tutarCoz(metin(fd, "tutar", 20));
  if (!tutar) return { hata: "Tutar yaz." };
  const cek = fd.get("yon") === "cek";
  const { error } = await supabase.from("savings_contributions").insert({
    goal_id: goalId,
    amount: cek ? -tutar : tutar,
    note: metin(fd, "not", 100) || null,
  });
  if (error) return { hata: "Kaydedilemedi. Tekrar dene." };

  const [{ data: hedef }, ad] = await Promise.all([
    supabase.from("savings_goals").select("name, emoji").eq("id", goalId).maybeSingle(),
    benimAdim(),
  ]);
  if (hedef) {
    await aileyeBildir(
      "hedef",
      cek ? `${hedef.emoji} ${ad} "${hedef.name}" hedefinden para çekti` : `${hedef.emoji} ${ad} "${hedef.name}" hedefine para ekledi`,
      tl(tutar),
      "/cuzdan/hedefler",
    );
  }
  refresh();
  return { tamam: true };
}

// ---------- Kartlar ve taksitler ----------
export async function kartKaydet(_o: FinansDurumu, fd: FormData): Promise<FinansDurumu> {
  const name = metin(fd, "ad", 40);
  if (!name) return { hata: "Karta bir ad ver (ör. Bonus, Maximum). Kart numarası yazma." };
  const limitHam = metin(fd, "limit", 20);
  return kaydet("credit_cards", metin(fd, "id", 36), {
    name,
    statement_day: gun(fd, "kesim"),
    due_day: gun(fd, "sonOdeme"),
    card_limit: limitHam ? tutarCoz(limitHam) : null,
  });
}

export async function taksitKaydet(_o: FinansDurumu, fd: FormData): Promise<FinansDurumu> {
  const name = metin(fd, "ad", 60);
  const total = tutarCoz(metin(fd, "toplam", 20));
  const count = Number(fd.get("sayi"));
  const ilkAy = metin(fd, "ilkAy", 7);
  const kat = metin(fd, "kategori", 30);
  if (!name) return { hata: "Ne aldığını yaz (ör. Buzdolabı)." };
  if (!total) return { hata: "Toplam tutarı yaz." };
  if (!Number.isInteger(count) || count < 1 || count > 120) return { hata: "Taksit sayısı 1-120 arası olmalı." };
  if (!/^\d{4}-\d{2}$/.test(ilkAy)) return { hata: "İlk taksit ayını seç." };
  return kaydet("installments", metin(fd, "id", 36), {
    name,
    total_amount: total,
    installment_count: count,
    first_month: `${ilkAy}-01`,
    card_id: metin(fd, "kart", 36) || null,
    category: GIDER_KATEGORILERI.some((k) => k.kod === kat) ? kat : "diger",
  });
}

// ---------- Garantiler ----------
export async function garantiKaydet(_o: FinansDurumu, fd: FormData): Promise<FinansDurumu> {
  const productName = metin(fd, "ad", 80);
  const alis = tarih(fd, "alis");
  const ay = Number(fd.get("sure"));
  const fiyatHam = metin(fd, "fiyat", 20);
  if (!productName) return { hata: "Ürün adını yaz." };
  if (!alis) return { hata: "Alış tarihini seç." };
  if (!Number.isInteger(ay) || ay < 1 || ay > 240) return { hata: "Garanti süresi (ay) 1-240 arası olmalı." };
  return kaydet("warranties", metin(fd, "id", 36), {
    product_name: productName,
    brand: metin(fd, "marka", 60) || null,
    store: metin(fd, "magaza", 60) || null,
    purchase_date: alis,
    warranty_months: ay,
    price: fiyatHam ? tutarCoz(fiyatHam) : null,
    serial_no: metin(fd, "seri", 60) || null,
    note: metin(fd, "not", 200) || null,
  });
}
