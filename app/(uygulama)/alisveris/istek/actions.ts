"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { tutarCoz } from "@/lib/cuzdan-sabitler";
import { baslikGecerliMi, linkGecerliMi, linkOnizle, linktenBaslik } from "@/lib/link-onizleme";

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

  const siteBasligi = url && baslikGecerliMi(bilgi.baslik, url) ? bilgi.baslik : null;
  const linkBasligi = url ? linktenBaslik(url) : null;
  const title = elleBaslik || siteBasligi || linkBasligi || (url ? url.hostname.replace(/^www\./, "") : "");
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
    bilgi:
      url && !siteBasligi
        ? "Site sayfasını okumamıza izin vermedi; adı linkten aldık. Fiyatı ve adı \"Düzenle\" ile yazabilirsin."
        : undefined,
  };
}

export async function istekGuncelle(id: string, baslik: string, fiyat: string): Promise<string | null> {
  const supabase = await istemci();
  const title = baslik.trim().slice(0, 160);
  if (!title) return "Ad boş olamaz.";
  const price = fiyat.trim() ? tutarCoz(fiyat) : null;
  if (fiyat.trim() && !price) return "Fiyat geçerli değil.";
  const { error } = await supabase.from("wishlist_items").update({ title, price }).eq("id", id);
  refresh();
  return error ? "Kaydedilemedi." : null;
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
