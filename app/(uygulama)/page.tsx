import Link from "next/link";
import { Suspense } from "react";
import { KinlyLogo } from "@/app/kinly-logo";
import { getAileliOturum, getAileUyeleri } from "@/lib/aile";
import { getKilerOzeti } from "@/lib/kiler";
import { getListeSayisi } from "@/lib/alisveris";
import { getAyOzeti, getBuDonem } from "@/lib/cuzdan";
import { getBekleyenler } from "@/lib/bekleyen";
import { getYaklasanOdemeler } from "@/lib/sabit";
import { getOkunmamisSayisi } from "@/lib/aile-kutusu";
import { CanliYenile } from "@/components/canli-yenile";
import { ayAdi, tl } from "@/lib/cuzdan-sabitler";
import { IlerlemeCubugu } from "@/components/ilerleme-cubugu";
import { AzalanlariEkleButonu } from "./azalanlari-ekle";
import { miktarMetni, sktDurumu } from "@/lib/kiler-sabitler";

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
        <Suspense fallback={<ZilDugmesi sayi={0} />}>
          <Zil />
        </Suspense>
      </header>

      <Suspense fallback={<div className="h-24 animate-pulse rounded-3xl bg-kart" />}>
        <Selam />
      </Suspense>

      <Suspense fallback={null}>
        <BekleyenUyari />
      </Suspense>

      <Suspense fallback={<div className="mt-4 h-28 animate-pulse rounded-3xl bg-kart" />}>
        <CuzdanKarti />
      </Suspense>

      <Suspense fallback={null}>
        <OdemeKarti />
      </Suspense>

      <Suspense fallback={<div className="mt-4 h-24 animate-pulse rounded-3xl bg-kart" />}>
        <AlisverisKarti />
      </Suspense>

      <Suspense fallback={<div className="mt-4 h-32 animate-pulse rounded-3xl bg-kart" />}>
        <KilerKarti />
      </Suspense>

      <div className="mt-4 grid grid-cols-3 gap-3">
        <Kisayol href="/kiler" ad="Kiler" />
        <Kisayol href="/alisveris" ad="Alışveriş" />
        <Kisayol href="/cuzdan" ad="Cüzdan" />
      </div>
    </>
  );
}

async function Zil() {
  const { aile } = await getAileliOturum();
  const sayi = await getOkunmamisSayisi();
  return (
    <>
      <CanliYenile tablo="family_notifications" familyId={aile.id} />
      <ZilDugmesi sayi={sayi} />
    </>
  );
}

function ZilDugmesi({ sayi }: { sayi: number }) {
  return (
    <Link
      href="/bildirimler"
      aria-label={sayi > 0 ? `Aile kutusu, ${sayi} yeni` : "Aile kutusu"}
      className="relative ml-auto flex h-11 w-11 items-center justify-center rounded-full bg-kart text-xl"
    >
      📬
      {sayi > 0 && (
        <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-vurgu px-1 text-xs font-extrabold text-zemin">
          {sayi > 9 ? "9+" : sayi}
        </span>
      )}
    </Link>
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
          Ailende {uyeler.length} kişi var.
        </p>
      )}
    </div>
  );
}

async function KilerKarti() {
  const { bugun, sktYaklasan, azalan, toplamUrun } = await getKilerOzeti();

  if (toplamUrun === 0) {
    return (
      <Link href="/kiler/yeni?tara=1" className="mt-4 block rounded-3xl bg-kart p-5">
        <p className="font-extrabold">🫙 Kilerini doldur</p>
        <p className="mt-1 text-sm font-semibold text-yazi-2">
          İlk ürünü barkod okutarak ekle; SKT ve azalan ürünler burada görünür.
        </p>
      </Link>
    );
  }

  if (sktYaklasan.length === 0 && azalan.length === 0) {
    return (
      <Link href="/kiler" className="mt-4 block rounded-3xl bg-kart p-5">
        <p className="font-extrabold">🫙 Kiler yolunda</p>
        <p className="mt-1 text-sm font-semibold text-yazi-2">
          {toplamUrun} ürün takipte. SKT&apos;si yaklaşan ya da azalan ürün yok.
        </p>
      </Link>
    );
  }

  return (
    <div className="mt-4 flex flex-col gap-3">
      {sktYaklasan.length > 0 && (
        <OzetListesi
          baslik={`⏰ SKT yaklaşan (${sktYaklasan.length})`}
          satirlar={sktYaklasan.slice(0, 4).map((u) => ({
            id: u.id,
            ad: u.name,
            sag: sktDurumu(u.nextExpiry, bugun).metin,
          }))}
        />
      )}
      {azalan.length > 0 && (
        <OzetListesi
          baslik={`📉 Azalan (${azalan.length})`}
          satirlar={azalan.slice(0, 4).map((u) => ({
            id: u.id,
            ad: u.name,
            sag: miktarMetni(u.quantity, u.unit),
          }))}
          alt={<AzalanlariEkleButonu />}
        />
      )}
    </div>
  );
}

async function BekleyenUyari() {
  const liste = await getBekleyenler();
  if (liste.length === 0) return null;
  const toplam = liste.reduce((s, b) => s + b.tutar, 0);
  return (
    <Link
      href="/cuzdan"
      className="mt-4 flex items-center justify-between gap-3 rounded-3xl border-2 border-vurgu/60 bg-kart p-5"
    >
      <div>
        <p className="font-extrabold">🧾 {liste.length} harcama onay bekliyor</p>
        <p className="mt-1 text-sm font-semibold text-yazi-2">Kategorisini seç, tek dokunuşla ekle</p>
      </div>
      <span className="shrink-0 text-lg font-extrabold text-vurgu">{tl(toplam, true)}</span>
    </Link>
  );
}

async function CuzdanKarti() {
  const { ay } = await getBuDonem();
  const o = await getAyOzeti(ay);
  const oran = o.toplamLimit ? o.gider / o.toplamLimit : 0;

  return (
    <Link href="/cuzdan" className="mt-4 block rounded-3xl bg-kart p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="font-extrabold">💰 {ayAdi(ay)}</p>
        <p className="text-sm font-bold text-yazi-2">Gelir {tl(o.gelir, true)}</p>
      </div>
      <p className="mt-2 text-2xl font-extrabold text-vurgu">
        {tl(o.gider, true)} <span className="text-sm font-bold text-yazi-2">harcandı</span>
      </p>
      {o.toplamLimit ? (
        <div className="mt-3">
          <IlerlemeCubugu oran={oran} limitli />
          <p className={`mt-1.5 text-xs font-bold ${oran >= 0.8 ? "text-vurgu" : "text-yazi-2"}`}>
            {oran >= 1
              ? `Limit ${tl(o.gider - o.toplamLimit, true)} aşıldı`
              : `Limitten ${tl(o.toplamLimit - o.gider, true)} kaldı (%${Math.round(oran * 100)})`}
          </p>
        </div>
      ) : (
        o.islemler.length === 0 && (
          <p className="mt-1 text-sm font-semibold text-yazi-2">Maaşını ve harcamalarını eklemeye başla.</p>
        )
      )}
    </Link>
  );
}

async function OdemeKarti() {
  const odemeler = await getYaklasanOdemeler();
  if (odemeler.length === 0) return null;
  return (
    <Link href="/cuzdan/sabit" className="mt-4 block rounded-3xl bg-kart p-5">
      <p className="mb-2 font-extrabold">📅 Yaklaşan ödemeler ({odemeler.length})</p>
      <ul className="flex flex-col">
        {odemeler.slice(0, 4).map((o) => (
          <li key={o.id} className="flex items-center justify-between gap-3 py-1.5">
            <span className="truncate font-semibold">{o.name}</span>
            <span className="shrink-0 text-sm font-bold">
              {tl(o.amount, true)}{" "}
              <span className="text-vurgu">
                · {o.kalanGun < 0 ? `${-o.kalanGun} gün gecikti` : o.kalanGun === 0 ? "bugün" : `${o.kalanGun} gün`}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </Link>
  );
}

async function AlisverisKarti() {
  const sayi = await getListeSayisi();
  return (
    <Link href="/alisveris" className="mt-4 flex items-center justify-between gap-3 rounded-3xl bg-kart p-5">
      <div>
        <p className="font-extrabold">🛒 Alışveriş listesi</p>
        <p className="mt-1 text-sm font-semibold text-yazi-2">
          {sayi > 0 ? `${sayi} ürün alınmayı bekliyor` : "Liste boş"}
        </p>
      </div>
      <span className="text-2xl font-extrabold text-vurgu">{sayi > 0 ? sayi : "+"}</span>
    </Link>
  );
}

function OzetListesi({
  baslik,
  satirlar,
  alt,
}: {
  baslik: string;
  satirlar: { id: string; ad: string; sag: string }[];
  alt?: React.ReactNode;
}) {
  return (
    <div className="rounded-3xl bg-kart p-5">
      <p className="mb-2 font-extrabold">{baslik}</p>
      <ul className="flex flex-col">
        {satirlar.map((s) => (
          <li key={s.id}>
            <Link href={`/kiler/${s.id}`} className="flex items-center justify-between gap-3 py-1.5">
              <span className="truncate font-semibold">{s.ad}</span>
              <span className="shrink-0 text-sm font-bold text-vurgu">{s.sag}</span>
            </Link>
          </li>
        ))}
      </ul>
      {alt}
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
