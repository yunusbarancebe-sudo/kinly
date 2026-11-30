import type { Metadata } from "next";
import { Suspense } from "react";
import { getAileliOturum } from "@/lib/aile";
import { getAileKutusu } from "@/lib/aile-kutusu";
import { GeriBaslik } from "@/components/geri-baslik";
import { CanliYenile } from "@/components/canli-yenile";
import { AileKutusu } from "./aile-kutusu";

export const metadata: Metadata = { title: "Aile kutusu · kinly" };

export default function BildirimlerSayfasi() {
  return (
    <>
      <GeriBaslik href="/" baslik="Aile kutusu" alt="Ailede olanlar ve mesajlar" />
      <Suspense fallback={<div className="h-80 animate-pulse rounded-3xl bg-kart" />}>
        <Icerik />
      </Suspense>
    </>
  );
}

async function Icerik() {
  const { aile } = await getAileliOturum();
  const olaylar = await getAileKutusu();
  return (
    <>
      <CanliYenile tablo="family_notifications" familyId={aile.id} />
      <AileKutusu olaylar={olaylar} />
    </>
  );
}
