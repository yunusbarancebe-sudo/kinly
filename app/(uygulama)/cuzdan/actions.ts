"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  cuzdanKategori,
  GELIR_KATEGORILERI,
  GIDER_KATEGORILERI,
  ODEME_SEKILLERI,
  tl,
  tutarCoz,
} from "@/lib/cuzdan-sabitler";
import { aileyeBildir, benimAdim } from "@/lib/aile-bildirim";

async function aileliIstemci() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) redirect("/giris");
  return supabase;
}

export type IslemDurumu = { hata?: string; tamam?: boolean };

function alanlar(formData: FormData) {
  const kind = formData.get("tur") === "income" ? "income" : "expense";
  const amount = tutarCoz(String(formData.get("tutar") ?? ""));
  const kategoriKodu = String(formData.get("kategori") ?? "");
  const tarih = String(formData.get("tarih") ?? "");
  const odeme = String(formData.get("odeme") ?? "");
  const note = String(formData.get("not") ?? "").trim().slice(0, 200) || null;

  if (!amount) return { hata: "Geçerli bir tutar yaz. Örn. 250 ya da 1.250,50" } as const;
  if (amount > 100_000_000) return { hata: "Tutar çok büyük." } as const;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tarih)) return { hata: "Tarihi seç." } as const;

  const liste = kind === "income" ? GELIR_KATEGORILERI : GIDER_KATEGORILERI;
  const category = liste.some((k) => k.kod === kategoriKodu) ? kategoriKodu : liste[liste.length - 1].kod;

  return {
    veri: {
      kind,
      amount,
      category,
      occurred_on: tarih,
      payment_method: kind === "expense" && ODEME_SEKILLERI.some((o) => o.kod === odeme) ? odeme : null,
      note,
    },
  } as const;
}

export async function islemEkle(_o: IslemDurumu, formData: FormData): Promise<IslemDurumu> {
  const supabase = await aileliIstemci();
  const s = alanlar(formData);
  if ("hata" in s) return { hata: s.hata };
  const { error } = await supabase.from("transactions").insert(s.veri);
  if (error) return { hata: "Kaydedilemedi. Tekrar dene." };

  const ad = await benimAdim();
  const kat = cuzdanKategori(s.veri.category).ad;
  const gelir = s.veri.kind === "income";
  await aileyeBildir(
    gelir ? "gelir" : "gider",
    gelir ? `💼 ${ad} gelir ekledi` : `💸 ${ad} harcama yaptı`,
    `${s.veri.note ? `${s.veri.note} · ` : ""}${kat} · ${tl(s.veri.amount)}`,
    `/cuzdan?gun=${s.veri.occurred_on}`,
  );
  redirect(`/cuzdan?gun=${s.veri.occurred_on}`);
}

export async function islemGuncelle(_o: IslemDurumu, formData: FormData): Promise<IslemDurumu> {
  const supabase = await aileliIstemci();
  const id = String(formData.get("id") ?? "");
  const s = alanlar(formData);
  if ("hata" in s) return { hata: s.hata };
  const { error } = await supabase.from("transactions").update(s.veri).eq("id", id);
  if (error) return { hata: "Kaydedilemedi. Tekrar dene." };
  redirect(`/cuzdan?gun=${s.veri.occurred_on}`);
}

export async function islemSil(id: string, tarih: string) {
  const supabase = await aileliIstemci();
  await supabase.from("transactions").delete().eq("id", id);
  redirect(/^\d{4}-\d{2}-\d{2}$/.test(tarih) ? `/cuzdan?gun=${tarih}` : "/cuzdan");
}

export type DonemDurumu = { hata?: string; tamam?: boolean };

// Cüzdan ayının başladığı gün (maaş günü).
export async function donemGunuKaydet(_o: DonemDurumu, formData: FormData): Promise<DonemDurumu> {
  const supabase = await aileliIstemci();
  const gun = Number(formData.get("gun"));
  if (!Number.isInteger(gun) || gun < 1 || gun > 31) return { hata: "Bir gün seç." };
  const { error } = await supabase.rpc("set_month_start_day", { p_day: gun });
  if (error) return { hata: "Kaydedilemedi. Tekrar dene." };
  refresh();
  return { tamam: true };
}

export type ButceDurumu = { hata?: string; tamam?: boolean };

// Bütçe formundaki her "limit_<kategori>" alanını kaydeder; boş alanlar limiti kaldırır.
export async function butceKaydet(_o: ButceDurumu, formData: FormData): Promise<ButceDurumu> {
  const supabase = await aileliIstemci();
  const familyId = String(formData.get("familyId") ?? "");
  const gecerli = new Set(["toplam", ...GIDER_KATEGORILERI.map((k) => k.kod)]);

  const kaydet: { family_id: string; category: string; monthly_limit: number; updated_at: string }[] = [];
  const sil: string[] = [];
  for (const [ad, deger] of formData.entries()) {
    if (!ad.startsWith("limit_")) continue;
    const kod = ad.slice(6);
    if (!gecerli.has(kod)) continue;
    const ham = String(deger).trim();
    if (!ham) {
      sil.push(kod);
      continue;
    }
    const tutar = tutarCoz(ham);
    if (!tutar) return { hata: `"${ham}" geçerli bir tutar değil.` };
    kaydet.push({ family_id: familyId, category: kod, monthly_limit: tutar, updated_at: new Date().toISOString() });
  }

  if (kaydet.length) {
    const { error } = await supabase.from("budgets").upsert(kaydet, { onConflict: "family_id,category" });
    if (error) return { hata: "Kaydedilemedi. Tekrar dene." };
  }
  if (sil.length) {
    await supabase.from("budgets").delete().in("category", sil);
  }
  refresh();
  return { tamam: true };
}
