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

export async function cikisYap() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/giris");
}
