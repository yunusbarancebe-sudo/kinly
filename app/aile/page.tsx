import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { KinlyLogo } from "@/app/kinly-logo";
import { getOturum } from "@/lib/aile";
import { AileFormlari } from "./aile-formlari";
import { cikisYap } from "./actions";

export const metadata: Metadata = { title: "Aile · kinly" };

export default function AileSayfasi() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-5 pt-[max(3rem,env(safe-area-inset-top))] pb-[max(3rem,env(safe-area-inset-bottom))]">
      <div className="flex flex-col items-center gap-3 text-center">
        <KinlyLogo size={64} />
        <h1 className="text-3xl font-extrabold">Ailene hoş geldin</h1>
        <p className="font-semibold text-yazi-2">
          Kiler, alışveriş ve bütçe aile içinde ortak tutulur.
        </p>
      </div>
      <Suspense fallback={<div className="h-80 animate-pulse rounded-3xl bg-kart" />}>
        <AileIcerigi />
      </Suspense>
    </main>
  );
}

async function AileIcerigi() {
  const oturum = await getOturum();
  if (oturum.aile) redirect("/");

  return (
    <>
      <AileFormlari />
      <form action={cikisYap} className="text-center text-sm text-yazi-2">
        {oturum.email} olarak giriş yaptın.{" "}
        <button type="submit" className="font-bold underline underline-offset-4">
          Çıkış yap
        </button>
      </form>
    </>
  );
}
