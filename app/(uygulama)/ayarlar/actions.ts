"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type KodYenileDurumu = { hata?: string };

export async function davetKodunuYenile(): Promise<KodYenileDurumu> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) redirect("/giris");

  const { error } = await supabase.rpc("regenerate_invite_code");
  if (error) {
    return {
      hata: error.code === "P0001" ? error.message : "Kod yenilenemedi. Tekrar dene.",
    };
  }
  refresh();
  return {};
}

export type AdDurumu = { hata?: string; tamam?: boolean };

// Kullanıcının aile içinde görünen adını değiştirir (RLS: sadece kendi satırı).
export async function adiDegistir(_o: AdDurumu, formData: FormData): Promise<AdDurumu> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const uid = data?.claims?.sub;
  if (!uid) redirect("/giris");

  const ad = String(formData.get("ad") ?? "").trim().slice(0, 40);
  if (!ad) return { hata: "Adını yaz." };

  const { error } = await supabase.from("profiles").update({ display_name: ad }).eq("id", uid);
  if (error) return { hata: "Ad kaydedilemedi. Tekrar dene." };

  refresh();
  return { tamam: true };
}

// Siri/Kısayollar için kişisel anahtar üretir (eskisi geçersiz olur). Anahtar sadece bir kez gösterilir.
export async function kisayolAnahtariOlustur(): Promise<{ anahtar?: string; hata?: string }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_shortcut_token");
  if (error) return { hata: error.code === "P0001" ? error.message : "Anahtar oluşturulamadı." };
  return { anahtar: String(data) };
}

export async function cikisYap() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/giris");
}
