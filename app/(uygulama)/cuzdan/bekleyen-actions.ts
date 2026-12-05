"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { cuzdanKategori, GIDER_KATEGORILERI, tl } from "@/lib/cuzdan-sabitler";
import { aileyeBildir, benimAdim } from "@/lib/aile-bildirim";

async function istemci() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) redirect("/giris");
  return supabase;
}

// Bekleyen harcamayı seçilen kategoriyle Cüzdan'a işler.
export async function bekleyenOnayla(
  id: string,
  kategori: string,
  not: string,
  ozet: { tutar: number; yer: string; tarih: string },
): Promise<{ hata?: string }> {
  const supabase = await istemci();
  const kod = GIDER_KATEGORILERI.some((k) => k.kod === kategori) ? kategori : "diger";
  const { error } = await supabase.rpc("pending_confirm", { p_id: id, p_category: kod, p_note: not.trim().slice(0, 200) });
  if (error) return { hata: "Eklenemedi. Tekrar dene." };

  const ad = await benimAdim();
  await aileyeBildir(
    "gider",
    `💸 ${ad} harcama yaptı`,
    `${not.trim() ? `${not.trim()} · ` : ""}${cuzdanKategori(kod).ad} · ${tl(ozet.tutar)}`,
    `/cuzdan?gun=${ozet.tarih}`,
  );
  refresh();
  return {};
}

export async function bekleyenSil(id: string) {
  const supabase = await istemci();
  await supabase.from("pending_expenses").delete().eq("id", id);
  refresh();
}
