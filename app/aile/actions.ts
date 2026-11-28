"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type AileFormDurumu = { hata?: string };

// Veritabanı fonksiyonlarının Türkçe hata mesajlarını kullanıcıya gösteririz (kod P0001).
function hataMetni(error: { code?: string; message: string }) {
  if (error.code === "P0001") return error.message;
  return "Bir şeyler ters gitti. Biraz sonra tekrar dene.";
}

async function girisZorunlu() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) redirect("/giris");
  return supabase;
}

export async function aileKur(_o: AileFormDurumu, formData: FormData): Promise<AileFormDurumu> {
  const supabase = await girisZorunlu();
  const ad = String(formData.get("ad") ?? "").trim();
  const aileAdi = String(formData.get("aileAdi") ?? "").trim();
  if (!ad) return { hata: "Adını yaz." };
  if (!aileAdi) return { hata: "Aileye bir ad ver." };

  const { error } = await supabase.rpc("create_family", {
    p_name: aileAdi,
    p_display_name: ad,
  });
  if (error) return { hata: hataMetni(error) };
  redirect("/");
}

export async function aileyeKatil(
  _o: AileFormDurumu,
  formData: FormData,
): Promise<AileFormDurumu> {
  const supabase = await girisZorunlu();
  const ad = String(formData.get("ad") ?? "").trim();
  const kod = String(formData.get("kod") ?? "").trim();
  if (!ad) return { hata: "Adını yaz." };
  if (!kod) return { hata: "Davet kodunu yaz." };

  const { error } = await supabase.rpc("join_family", { p_code: kod, p_display_name: ad });
  if (error) return { hata: hataMetni(error) };
  redirect("/");
}

export async function cikisYap() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/giris");
}
