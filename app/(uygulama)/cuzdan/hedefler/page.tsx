import type { Metadata } from "next";
import { Suspense } from "react";
import { getHedefler } from "@/lib/finans";
import { GeriBaslik } from "@/components/geri-baslik";
import { HedefListesi } from "./hedef-listesi";

export const metadata: Metadata = { title: "Birikim hedefleri · kinly" };

export default function HedeflerSayfasi() {
  return (
    <>
      <GeriBaslik href="/cuzdan" baslik="Birikim hedefleri" alt="Tatil, araba, acil durum fonu…" />
      <Suspense fallback={<div className="h-80 animate-pulse rounded-3xl bg-kart" />}>
        <Icerik />
      </Suspense>
    </>
  );
}

async function Icerik() {
  return <HedefListesi hedefler={await getHedefler()} />;
}
