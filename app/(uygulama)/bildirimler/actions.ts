"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { aileyeBildir, benimAdim } from "@/lib/aile-bildirim";

export type MesajDurumu = { hata?: string };

export async function mesajGonder(_o: MesajDurumu, fd: FormData): Promise<MesajDurumu> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) redirect("/giris");
  const metin = String(fd.get("mesaj") ?? "").trim().slice(0, 500);
  if (!metin) return { hata: "Bir şey yaz." };
  const ad = await benimAdim();
  await aileyeBildir("mesaj", `💬 ${ad}`, metin, "/bildirimler");
  refresh();
  return {};
}

export async function okunduIsaretle() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const uid = data?.claims?.sub;
  if (!uid) return;
  await supabase.from("profiles").update({ inbox_seen_at: new Date().toISOString() }).eq("id", uid);
}

export async function olaySil(id: string) {
  const supabase = await createClient();
  await supabase.from("family_notifications").delete().eq("id", id);
  refresh();
}
