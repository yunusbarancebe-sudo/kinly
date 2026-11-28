import type { Metadata } from "next";
import { Suspense } from "react";
import { getAileliOturum } from "@/lib/aile";
import { createClient } from "@/lib/supabase/server";
import { GeriBaslik } from "@/components/geri-baslik";
import { IstekListesi, type IstekKalemi } from "./istek-listesi";

export const metadata: Metadata = { title: "İstek listesi · kinly" };

export default function IstekSayfasi() {
  return (
    <>
      <GeriBaslik href="/alisveris" baslik="İstek listesi" alt="Beğendiğin ürünün linkini yapıştır" />
      <Suspense fallback={<div className="h-80 animate-pulse rounded-3xl bg-kart" />}>
        <Icerik />
      </Suspense>
    </>
  );
}

async function Icerik() {
  await getAileliOturum();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("wishlist_items")
    .select("id, url, title, image_url, price, note, bought")
    .order("bought")
    .order("created_at", { ascending: false });
  if (error) throw new Error(`İstek listesi okunamadı: ${error.message}`);
  const kalemler: IstekKalemi[] = (data ?? []).map((r) => ({
    id: r.id as string,
    url: (r.url as string | null) ?? null,
    title: r.title as string,
    imageUrl: (r.image_url as string | null) ?? null,
    price: r.price === null ? null : Number(r.price),
    note: (r.note as string | null) ?? null,
    bought: r.bought as boolean,
  }));
  return <IstekListesi kalemler={kalemler} />;
}
