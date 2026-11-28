import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getIslem } from "@/lib/cuzdan";
import { bugunTR } from "@/lib/kiler-sabitler";
import { IslemFormu } from "../islem-formu";

export const metadata: Metadata = { title: "Kaydı düzenle · kinly" };

export default function IslemSayfasi({ params }: PageProps<"/cuzdan/[id]">) {
  return (
    <>
      <header className="mb-4 flex items-center gap-3">
        <Link href="/cuzdan" aria-label="Cüzdana dön" className="rounded-full bg-kart px-3 py-2 font-extrabold">
          ←
        </Link>
        <h1 className="text-2xl font-extrabold">Kaydı düzenle</h1>
      </header>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-kart" />}>
        <Icerik params={params} />
      </Suspense>
    </>
  );
}

async function Icerik({ params }: { params: PageProps<"/cuzdan/[id]">["params"] }) {
  const { id } = await params;
  const islem = await getIslem(id);
  if (!islem) notFound();
  return <IslemFormu baslangicTuru={islem.kind} bugun={bugunTR()} islem={islem} />;
}
