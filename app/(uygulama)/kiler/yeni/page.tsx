import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { YeniUrunFormu } from "./yeni-urun-formu";
import { getAileliOturum } from "@/lib/aile";

export const metadata: Metadata = { title: "Ürün ekle · kinly" };

export default function YeniUrunSayfasi() {
  return (
    <>
      <header className="mb-5 flex items-center gap-3">
        <Link href="/kiler" aria-label="Kilere dön" className="rounded-full bg-kart px-3 py-2 font-extrabold">
          ←
        </Link>
        <h1 className="text-2xl font-extrabold">Ürün ekle</h1>
      </header>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-kart" />}>
        <Icerik />
      </Suspense>
    </>
  );
}

async function Icerik() {
  const { aile } = await getAileliOturum();
  return <YeniUrunFormu familyId={aile.id} />;
}
