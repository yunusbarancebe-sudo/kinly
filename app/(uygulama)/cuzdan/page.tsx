import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getAyOzeti, type Islem } from "@/lib/cuzdan";
import { getBekleyenler } from "@/lib/bekleyen";
import { BekleyenHarcamalar } from "./bekleyen-harcamalar";
import { bugunTR } from "@/lib/kiler-sabitler";
import { getAileliOturum } from "@/lib/aile";
import {
  ayAdi,
  ayGecerliMi,
  ayKaydir,
  cuzdanKategori,
  donemEtiketi,
  gunBasligi,
  tarihinDonemi,
  tl,
} from "@/lib/cuzdan-sabitler";
import { IlerlemeCubugu } from "@/components/ilerleme-cubugu";
import { Kart } from "@/components/ui";

export const metadata: Metadata = { title: "Cüzdan · kinly" };

export default function CuzdanSayfasi({ searchParams }: PageProps<"/cuzdan">) {
  return (
    <>
      <header className="mb-4 flex items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Cüzdan</h1>
          <p className="mt-1 font-semibold text-yazi-2">Gelir, gider ve bütçe</p>
        </div>
      </header>

      <nav aria-label="Cüzdan bölümleri" className="-mx-5 mb-4 flex gap-2 overflow-x-auto px-5 pb-1">
        {[
          ["/cuzdan/sabit", "📅 Sabit ödemeler"],
          ["/cuzdan/butce", "🎚️ Ay & limitler"],
          ["/cuzdan/hedefler", "🎯 Hedefler"],
          ["/cuzdan/kartlar", "💳 Kart & taksit"],
          ["/cuzdan/garantiler", "🧾 Garantiler"],
          ["/cuzdan/analiz", "📊 Analiz"],
        ].map(([href, ad]) => (
          <Link key={href} href={href} className="shrink-0 rounded-full bg-kart px-4 py-2 text-sm font-extrabold">
            {ad}
          </Link>
        ))}
      </nav>

      <div className="mb-4 grid grid-cols-2 gap-3">
        <Link
          href="/cuzdan/yeni?tur=expense"
          className="rounded-2xl bg-vurgu px-4 py-3.5 text-center font-extrabold text-zemin transition active:scale-[0.98]"
        >
          − Harcama
        </Link>
        <Link
          href="/cuzdan/yeni?tur=income"
          className="rounded-2xl border-2 border-yazi-2/30 px-4 py-3 text-center font-extrabold transition active:scale-[0.98]"
        >
          + Gelir
        </Link>
      </div>

      <Suspense fallback={null}>
        <Bekleyenler />
      </Suspense>

      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-kart" />}>
        <CuzdanIcerigi searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Bekleyenler() {
  const liste = await getBekleyenler();
  if (liste.length === 0) return null;
  return (
    <div className="mb-4">
      <BekleyenHarcamalar liste={liste} />
    </div>
  );
}

async function CuzdanIcerigi({ searchParams }: { searchParams: PageProps<"/cuzdan">["searchParams"] }) {
  const { aile } = await getAileliOturum();
  const donemGunu = aile.donemGunu;
  const { ay: ayParam, gun: gunParam } = await searchParams;
  const buAy = tarihinDonemi(bugunTR(), donemGunu);
  // ?gun=YYYY-AA-GG → o tarihin düştüğü dönem (işlem kaydından sonra dönüş için)
  const ay = ayGecerliMi(ayParam)
    ? ayParam
    : typeof gunParam === "string" && /^\d{4}-\d{2}-\d{2}$/.test(gunParam)
      ? tarihinDonemi(gunParam, donemGunu)
      : buAy;
  const o = await getAyOzeti(ay);
  const kalan = o.gelir - o.gider;
  const limitOrani = o.toplamLimit ? o.gider / o.toplamLimit : 0;

  return (
    <div className="flex flex-col gap-4">
      <nav className="flex items-center justify-between rounded-2xl bg-kart p-1.5" aria-label="Ay seçimi">
        <Link href={`/cuzdan?ay=${ayKaydir(ay, -1)}`} className="rounded-xl px-4 py-2 text-xl font-extrabold" aria-label="Önceki ay">
          ‹
        </Link>
        <div className="text-center">
          <p className="font-extrabold">
            {ayAdi(ay)}
            {ay === buAy && <span className="ml-2 text-xs font-bold text-vurgu">bu ay</span>}
          </p>
          {donemGunu > 1 && (
            <Link href="/cuzdan/butce#donem" className="text-xs font-bold text-yazi-2">
              {donemEtiketi(ay, donemGunu)}
            </Link>
          )}
        </div>
        <Link
          href={`/cuzdan?ay=${ayKaydir(ay, 1)}`}
          className={`rounded-xl px-4 py-2 text-xl font-extrabold ${ay >= buAy ? "pointer-events-none opacity-30" : ""}`}
          aria-label="Sonraki ay"
          aria-disabled={ay >= buAy}
        >
          ›
        </Link>
      </nav>

      <Kart>
        <div className="grid grid-cols-3 gap-2 text-center">
          <Rakam etiket="Gelir" deger={tl(o.gelir, true)} />
          <Rakam etiket="Gider" deger={tl(o.gider, true)} vurgulu />
          <Rakam etiket="Kalan" deger={tl(kalan, true)} eksi={kalan < 0} />
        </div>
        {o.toplamLimit ? (
          <div className="mt-4">
            <div className="mb-1.5 flex justify-between text-sm font-bold">
              <span className="text-yazi-2">Aylık limit</span>
              <span className={limitOrani >= 1 ? "text-vurgu" : ""}>
                {tl(o.gider, true)} / {tl(o.toplamLimit, true)}
              </span>
            </div>
            <IlerlemeCubugu oran={limitOrani} limitli />
            {limitOrani >= 1 ? (
              <p className="mt-2 text-sm font-bold text-vurgu">Limit {tl(o.gider - o.toplamLimit, true)} aşıldı.</p>
            ) : limitOrani >= 0.8 ? (
              <p className="mt-2 text-sm font-bold text-vurgu">Limitin %{Math.round(limitOrani * 100)}&apos;i doldu.</p>
            ) : (
              <p className="mt-2 text-sm font-semibold text-yazi-2">
                Limitten {tl(o.toplamLimit - o.gider, true)} kaldı.
              </p>
            )}
          </div>
        ) : (
          <Link href="/cuzdan/butce" className="mt-4 block text-center text-sm font-bold text-yazi-2 underline underline-offset-4">
            Aylık harcama limiti belirle
          </Link>
        )}
      </Kart>

      {o.kategoriler.length > 0 && (
        <Kart>
          <p className="mb-3 font-extrabold">Harcama kırılımı</p>
          <ul className="flex flex-col gap-3.5">
            {o.kategoriler.map((k) => {
              const kat = cuzdanKategori(k.kod);
              const oran = k.limit ? k.tutar / k.limit : o.gider ? k.tutar / o.gider : 0;
              return (
                <li key={k.kod}>
                  <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                    <span className="font-bold">
                      {kat.emoji} {kat.ad}
                    </span>
                    <span className={`font-bold ${k.limit && k.tutar >= k.limit ? "text-vurgu" : ""}`}>
                      {tl(k.tutar, true)}
                      {k.limit ? (
                        <span className="text-yazi-2"> / {tl(k.limit, true)}</span>
                      ) : (
                        o.gider > 0 && <span className="text-yazi-2"> · %{Math.round((k.tutar / o.gider) * 100)}</span>
                      )}
                    </span>
                  </div>
                  <IlerlemeCubugu oran={oran} limitli={Boolean(k.limit)} />
                </li>
              );
            })}
          </ul>
        </Kart>
      )}

      <IslemListesi islemler={o.islemler} kisiler={o.kisiler} />
    </div>
  );
}

function Rakam({ etiket, deger, vurgulu, eksi }: { etiket: string; deger: string; vurgulu?: boolean; eksi?: boolean }) {
  return (
    <div>
      <p className="text-xs font-bold text-yazi-2">{etiket}</p>
      <p className={`mt-0.5 text-lg font-extrabold leading-tight ${vurgulu || eksi ? "text-vurgu" : ""}`}>{deger}</p>
    </div>
  );
}

function IslemListesi({ islemler, kisiler }: { islemler: Islem[]; kisiler: Record<string, string> }) {
  if (islemler.length === 0) {
    return (
      <div className="rounded-3xl bg-kart p-6 text-center">
        <p className="text-4xl">💸</p>
        <p className="mt-2 font-extrabold">Bu ay kayıt yok</p>
        <p className="mt-1 text-sm font-semibold text-yazi-2">
          Maaşını &quot;+ Gelir&quot;, harcamalarını &quot;− Harcama&quot; ile ekle.
        </p>
      </div>
    );
  }

  const gunler = new Map<string, Islem[]>();
  for (const i of islemler) gunler.set(i.occurredOn, [...(gunler.get(i.occurredOn) ?? []), i]);
  const kisiSayisi = Object.keys(kisiler).length;

  return (
    <div className="flex flex-col gap-4">
      {[...gunler.entries()].map(([gun, liste]) => (
        <section key={gun}>
          <h2 className="mb-2 px-1 text-sm font-extrabold text-yazi-2">{gunBasligi(gun)}</h2>
          <ul className="flex flex-col gap-2">
            {liste.map((i) => {
              const kat = cuzdanKategori(i.category);
              return (
                <li key={i.id}>
                  <Link href={`/cuzdan/${i.id}`} className="flex items-center gap-3 rounded-2xl bg-kart px-4 py-3">
                    <span className="text-2xl" aria-hidden="true">
                      {kat.emoji}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold">{i.note || kat.ad}</span>
                      <span className="block truncate text-xs font-semibold text-yazi-2">
                        {i.note ? kat.ad : ""}
                        {kisiSayisi > 1 && i.createdBy && kisiler[i.createdBy]
                          ? `${i.note ? " · " : ""}${kisiler[i.createdBy]}`
                          : ""}
                      </span>
                    </span>
                    <span className={`shrink-0 font-extrabold ${i.kind === "income" ? "text-yazi" : "text-vurgu"}`}>
                      {i.kind === "income" ? "+" : "−"}
                      {tl(i.amount)}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
