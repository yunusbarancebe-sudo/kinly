import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getAileliOturum } from "@/lib/aile";
import { bugunTR } from "@/lib/kiler-sabitler";
import { IslemFormu } from "../islem-formu";

export const metadata: Metadata = { title: "Yeni kayıt · kinly" };

export default function YeniIslemSayfasi({ searchParams }: PageProps<"/cuzdan/yeni">) {
  return (
    <>
      <header className="mb-4 flex items-center gap-3">
        <Link href="/cuzdan" aria-label="Cüzdana dön" className="rounded-full bg-kart px-3 py-2 font-extrabold">
          ←
        </Link>
        <h1 className="text-2xl font-extrabold">Yeni kayıt</h1>
      </header>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-kart" />}>
        <Icerik searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Icerik({ searchParams }: { searchParams: PageProps<"/cuzdan/yeni">["searchParams"] }) {
  await getAileliOturum();
  const { tur } = await searchParams;
  return <IslemFormu baslangicTuru={tur === "income" ? "income" : "expense"} bugun={bugunTR()} />;
}
