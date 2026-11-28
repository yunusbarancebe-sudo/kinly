import type { Metadata } from "next";
import { Suspense } from "react";
import { getGarantiler } from "@/lib/finans";
import { bugunTR } from "@/lib/kiler-sabitler";
import { GeriBaslik } from "@/components/geri-baslik";
import { GarantiListesi } from "./garanti-listesi";

export const metadata: Metadata = { title: "Garantiler · kinly" };

export default function GarantilerSayfasi() {
  return (
    <>
      <GeriBaslik href="/cuzdan" baslik="Garanti takibi" alt="Beyaz eşya, elektronik… garanti ne zaman bitiyor?" />
      <Suspense fallback={<div className="h-80 animate-pulse rounded-3xl bg-kart" />}>
        <Icerik />
      </Suspense>
    </>
  );
}

async function Icerik() {
  const garantiler = await getGarantiler();
  return <GarantiListesi garantiler={garantiler} bugun={bugunTR()} />;
}
