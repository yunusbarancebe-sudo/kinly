import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getKilerUrunleri } from "@/lib/kiler";
import { bugunTR } from "@/lib/kiler-sabitler";
import { KilerListesi } from "./kiler-listesi";

export const metadata: Metadata = { title: "Kiler · kinly" };

export default function KilerSayfasi() {
  return (
    <>
      <header className="mb-5 flex items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Kiler</h1>
          <p className="mt-1 font-semibold text-yazi-2">Evdeki stok, SKT ve ilaç dolabı</p>
        </div>
        <Link href="/kiler/tarifler" className="shrink-0 rounded-full bg-kart px-4 py-2 text-sm font-extrabold">
          👩‍🍳 Ne pişirsem?
        </Link>
      </header>

      <div className="mb-5 grid grid-cols-2 gap-3">
        <Link
          href="/kiler/yeni?tara=1"
          className="flex items-center justify-center gap-2 rounded-2xl bg-vurgu px-4 py-3.5 font-extrabold text-zemin transition active:scale-[0.98]"
        >
          <BarkodIkonu /> Barkod okut
        </Link>
        <Link
          href="/kiler/yeni"
          className="flex items-center justify-center gap-2 rounded-2xl border-2 border-yazi-2/30 px-4 py-3 font-extrabold text-yazi transition active:scale-[0.98]"
        >
          + Elle ekle
        </Link>
      </div>

      <Suspense fallback={<div className="h-64 animate-pulse rounded-3xl bg-kart" />}>
        <KilerIcerigi />
      </Suspense>
    </>
  );
}

async function KilerIcerigi() {
  const urunler = await getKilerUrunleri();
  return <KilerListesi urunler={urunler} bugun={bugunTR()} />;
}

function BarkodIkonu() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
      <path d="M4 7V5a1 1 0 0 1 1-1h2M17 4h2a1 1 0 0 1 1 1v2M20 17v2a1 1 0 0 1-1 1h-2M7 20H5a1 1 0 0 1-1-1v-2M8 8v8M11 8v8M14 8v8M17 8v8" />
    </svg>
  );
}
