import Link from "next/link";
import { Suspense } from "react";
import { KinlyLogo } from "@/app/kinly-logo";
import { getAileliOturum, getAileUyeleri } from "@/lib/aile";

export default function AnaSayfa() {
  return (
    <>
      <header className="mb-6 flex items-center gap-3">
        <KinlyLogo size={44} />
        <div>
          <p className="text-2xl font-extrabold lowercase leading-none">kinly</p>
          <Suspense fallback={<p className="text-sm font-semibold text-yazi-2">&nbsp;</p>}>
            <AileAdi />
          </Suspense>
        </div>
      </header>

      <Suspense fallback={<div className="h-24 animate-pulse rounded-3xl bg-kart" />}>
        <Selam />
      </Suspense>

      <div className="mt-4 grid grid-cols-3 gap-3">
        <Kisayol href="/kiler" ad="Kiler" />
        <Kisayol href="/alisveris" ad="Alışveriş" />
        <Kisayol href="/cuzdan" ad="Cüzdan" />
      </div>
    </>
  );
}

async function AileAdi() {
  const { aile } = await getAileliOturum();
  return <p className="text-sm font-semibold text-yazi-2">{aile.name}</p>;
}

async function Selam() {
  const { userId } = await getAileliOturum();
  const uyeler = await getAileUyeleri();
  const ben = uyeler.find((u) => u.userId === userId);
  const tekKisi = uyeler.length < 2;

  return (
    <div className="rounded-3xl bg-kart p-5">
      <p className="text-xl font-extrabold">Merhaba{ben?.displayName ? `, ${ben.displayName}` : ""} 👋</p>
      {tekKisi ? (
        <p className="mt-2 font-semibold text-yazi-2">
          Ailende şimdilik sadece sen varsın.{" "}
          <Link href="/ayarlar" className="font-extrabold text-vurgu underline underline-offset-4">
            Davet kodunu paylaş
          </Link>
        </p>
      ) : (
        <p className="mt-2 font-semibold text-yazi-2">
          Ailende {uyeler.length} kişi var. Kiler ve bütçe özetleri yakında burada.
        </p>
      )}
    </div>
  );
}

function Kisayol({ href, ad }: { href: string; ad: string }) {
  return (
    <Link
      href={href}
      className="rounded-3xl bg-kart px-3 py-5 text-center text-sm font-extrabold transition active:scale-[0.98]"
    >
      {ad}
    </Link>
  );
}
