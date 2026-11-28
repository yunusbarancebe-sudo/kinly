import type { Metadata } from "next";
import { Suspense } from "react";
import { getKilerUrunleri } from "@/lib/kiler";
import { bugunTR, sktDurumu } from "@/lib/kiler-sabitler";
import { tarifOner } from "@/lib/tarifler";
import { GeriBaslik } from "@/components/geri-baslik";
import { TarifKartlari } from "./tarif-kartlari";

export const metadata: Metadata = { title: "Ne pişirsem? · kinly" };

export default function TariflerSayfasi() {
  return (
    <>
      <GeriBaslik href="/kiler" baslik="Ne pişirsem?" alt="Kilerdekilerle yapılabilecek ev yemekleri" />
      <Suspense fallback={<div className="h-80 animate-pulse rounded-3xl bg-kart" />}>
        <Icerik />
      </Suspense>
    </>
  );
}

async function Icerik() {
  const urunler = await getKilerUrunleri();
  const bugun = bugunTR();
  const oneriler = tarifOner(
    urunler
      .filter((u) => !u.isMedicine)
      .map((u) => {
        const d = sktDurumu(u.nextExpiry, bugun).tur;
        return { name: u.name, quantity: u.quantity, nextExpiry: u.nextExpiry, sktYakin: d === "yakin" || d === "gecti" };
      }),
  );

  if (oneriler.length === 0) {
    return (
      <div className="rounded-3xl bg-kart p-6 text-center">
        <p className="text-4xl">👩‍🍳</p>
        <p className="mt-2 font-extrabold">Henüz öneri yok</p>
        <p className="mt-1 text-sm font-semibold text-yazi-2">
          Kilere yumurta, domates, makarna, mercimek gibi temel ürünleri ekledikçe öneriler çıkar.
        </p>
      </div>
    );
  }
  return <TarifKartlari oneriler={oneriler} />;
}
