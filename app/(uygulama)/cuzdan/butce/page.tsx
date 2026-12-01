import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getAileliOturum } from "@/lib/aile";
import { getButceler } from "@/lib/cuzdan";
import { bugunTR } from "@/lib/kiler-sabitler";
import { ButceFormu } from "./butce-formu";
import { DonemFormu } from "./donem-formu";

export const metadata: Metadata = { title: "Bütçe limitleri · kinly" };

export default function ButceSayfasi() {
  return (
    <>
      <header className="mb-4 flex items-center gap-3">
        <Link href="/cuzdan" aria-label="Cüzdana dön" className="rounded-full bg-kart px-3 py-2 font-extrabold">
          ←
        </Link>
        <div>
          <h1 className="text-2xl font-extrabold">Ay ve limitler</h1>
          <p className="text-sm font-semibold text-yazi-2">Maaş günü ve aylık harcama limitleri.</p>
        </div>
      </header>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-kart" />}>
        <Icerik />
      </Suspense>
    </>
  );
}

async function Icerik() {
  const { aile } = await getAileliOturum();
  const butceler = await getButceler();
  return (
    <div className="flex flex-col gap-4">
      <DonemFormu gun={aile.donemGunu} bugun={bugunTR()} />
      <ButceFormu familyId={aile.id} butceler={butceler} />
    </div>
  );
}
