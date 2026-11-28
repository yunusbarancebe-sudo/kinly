"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { tutarCoz } from "@/lib/cuzdan-sabitler";
import { linkGecerliMi, linkOnizle } from "@/lib/link-onizleme";

async function istemci() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) redirect("/giris");
  return supabase;
}

export type IstekDurumu = { hata?: string; tamam?: boolean; bilgi?: string };

export async function istekEkle(_o: IstekDurumu, fd: FormData): Promise<IstekDurumu> {
  const supabase = await istemci();
  const ham = String(fd.get("link") ?? "").trim().slice(0, 1000);
  const elleBaslik = String(fd.get("baslik") ?? "").trim().slice(0, 160);
  const elleFiyat = tutarCoz(String(fd.get("fiyat") ?? ""));

  let url: URL | null = null;
  let bilgi = { baslik: null as string | null, gorsel: null as string | null, fiyat: null as number | null };
  if (ham) {
    url = linkGecerliMi(ham.match(/https?:\/\/\S+/)?.[0] ?? ham);
    if (!url) return { hata: "Bu geçerli bir web linki değil." };
    try {
      bilgi = await linkOnizle(url);
    } catch {
      // site izin vermedi / zaman aşımı; elle girilenlerle devam
    }
  }

  const title = elleBaslik || bilgi.baslik || (url ? url.hostname.replace(/^www\./, "") : "");
  if (!title) return { hata: "Bir link yapıştır ya da ne istediğini yaz." };

  const { error } = await supabase.from("wishlist_items").insert({
    url: url?.toString() ?? null,
    title,
    image_url: bilgi.gorsel,
    price: elleFiyat ?? bilgi.fiyat,
    note: String(fd.get("not") ?? "").trim().slice(0, 200) || null,
  });
  if (error) return { hata: "Eklenemedi. Tekrar dene." };
  refresh();
  return {
    tamam: true,
    bilgi: url && !bilgi.baslik ? "Site bilgileri okunamadı; başlığı dokunarak düzenleyebilirsin." : undefined,
  };
}

export async function istekAlindi(id: string, alindi: boolean) {
  const supabase = await istemci();
  await supabase.from("wishlist_items").update({ bought: alindi }).eq("id", id);
  refresh();
}

export async function istekSil(id: string) {
  const supabase = await istemci();
  await supabase.from("wishlist_items").delete().eq("id", id);
  refresh();
}
