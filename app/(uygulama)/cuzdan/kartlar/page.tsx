import type { Metadata } from "next";
import { Suspense } from "react";
import { getKartlarVeTaksitler } from "@/lib/finans";
import { GeriBaslik } from "@/components/geri-baslik";
import { KartTaksitListesi } from "./kart-taksit-listesi";

export const metadata: Metadata = { title: "Kartlar ve taksitler · kinly" };

export default function KartlarSayfasi() {
  return (
    <>
      <GeriBaslik href="/cuzdan" baslik="Kartlar ve taksitler" alt="Kart numarası saklanmaz; sadece ad ve tarihler." />
      <Suspense fallback={<div className="h-80 animate-pulse rounded-3xl bg-kart" />}>
        <Icerik />
      </Suspense>
    </>
  );
}

async function Icerik() {
  const veri = await getKartlarVeTaksitler();
  return <KartTaksitListesi {...veri} />;
}
