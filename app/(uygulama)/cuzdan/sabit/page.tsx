import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getSabitDurumlari } from "@/lib/sabit";
import { ayAdi, tl } from "@/lib/cuzdan-sabitler";
import { Kart } from "@/components/ui";
import { SabitListesi } from "./sabit-listesi";

export const metadata: Metadata = { title: "Sabit giderler · kinly" };

export default function SabitSayfasi() {
  return (
    <>
      <header className="mb-4 flex items-center gap-3">
        <Link href="/cuzdan" aria-label="Cüzdana dön" className="rounded-full bg-kart px-3 py-2 font-extrabold">
          ←
        </Link>
        <div>
          <h1 className="text-2xl font-extrabold">Sabit ödemeler</h1>
          <p className="text-sm font-semibold text-yazi-2">Kira, faturalar, abonelikler, maaş</p>
        </div>
      </header>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-kart" />}>
        <Icerik />
      </Suspense>
    </>
  );
}

async function Icerik() {
  const { ay, kalemler } = await getSabitDurumlari();
  const aktif = kalemler.filter((k) => k.active);
  const gider = aktif.filter((k) => k.kind === "expense");
  const toplamGider = gider.reduce((t, k) => t + k.amount, 0);
  const abonelik = gider.filter((k) => k.isSubscription).reduce((t, k) => t + k.amount, 0);
  const odenen = gider.filter((k) => k.odendi).reduce((t, k) => t + k.amount, 0);

  return (
    <div className="flex flex-col gap-4">
      {gider.length > 0 && (
        <Kart>
          <p className="text-sm font-bold text-yazi-2">{ayAdi(ay)} sabit giderler</p>
          <p className="mt-1 text-2xl font-extrabold">{tl(toplamGider, true)}</p>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center text-sm">
            <div>
              <p className="font-bold text-yazi-2">Ödendi</p>
              <p className="font-extrabold">{tl(odenen, true)}</p>
            </div>
            <div>
              <p className="font-bold text-yazi-2">Kalan</p>
              <p className="font-extrabold text-vurgu">{tl(toplamGider - odenen, true)}</p>
            </div>
            <div>
              <p className="font-bold text-yazi-2">Abonelik</p>
              <p className="font-extrabold">{tl(abonelik, true)}</p>
            </div>
          </div>
        </Kart>
      )}
      <SabitListesi kalemler={kalemler} />
    </div>
  );
}
