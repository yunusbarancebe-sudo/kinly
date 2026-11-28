import type { Metadata } from "next";
import { Suspense } from "react";
import { getAlisverisVerisi } from "@/lib/alisveris";
import { CanliYenile } from "@/components/canli-yenile";
import { AlisverisListesi } from "./alisveris-listesi";

export const metadata: Metadata = { title: "Alışveriş · kinly" };

export default function AlisverisSayfasi() {
  return (
    <>
      <header className="mb-5">
        <h1 className="text-3xl font-extrabold tracking-tight">Alışveriş</h1>
        <p className="mt-1 font-semibold text-yazi-2">Ailenin ortak listesi</p>
      </header>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-3xl bg-kart" />}>
        <AlisverisIcerigi />
      </Suspense>
    </>
  );
}

async function AlisverisIcerigi() {
  const veri = await getAlisverisVerisi();
  return (
    <>
      <CanliYenile tablo="shopping_items" familyId={veri.familyId} />
      <AlisverisListesi kalemler={veri.kalemler} oneriler={veri.oneriler} azalanSayisi={veri.azalanSayisi} />
    </>
  );
}
