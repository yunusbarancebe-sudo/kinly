import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getFiyatGecmisi, getKilerUrunu } from "@/lib/kiler";
import { bugunTR, kategori, miktarMetni, sktDurumu, tarihKisa } from "@/lib/kiler-sabitler";
import { tl } from "@/lib/cuzdan-sabitler";
import { getAileliOturum } from "@/lib/aile";
import { UrunGorseli } from "@/components/urun-gorseli";
import { Kart } from "@/components/ui";
import {
  DuzenleFormu,
  ListeyeEkleButonu,
  PartiButonlari,
  StokEkleFormu,
  StokKontrol,
} from "./urun-kontrolleri";

export const metadata: Metadata = { title: "Ürün · kinly" };

export default function UrunSayfasi({ params, searchParams }: PageProps<"/kiler/[id]">) {
  return (
    <>
      <header className="mb-4">
        <Link href="/kiler" className="rounded-full bg-kart px-3 py-2 font-extrabold" aria-label="Kilere dön">
          ← Kiler
        </Link>
      </header>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-kart" />}>
        <UrunIcerigi params={params} searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function FiyatGecmisi({ urunId, birim }: { urunId: string; birim: string }) {
  const kayitlar = await getFiyatGecmisi(urunId);
  if (kayitlar.length === 0) return null;
  const fiyatlar = kayitlar.map((k) => k.price);
  const enDusuk = Math.min(...fiyatlar);
  const ortalama = fiyatlar.reduce((a, b) => a + b, 0) / fiyatlar.length;
  const enDusukKayit = kayitlar.find((k) => k.price === enDusuk)!;
  return (
    <Kart>
      <p className="mb-3 font-extrabold">💸 Fiyat geçmişi <span className="text-sm font-semibold text-yazi-2">({birim} başı)</span></p>
      <div className="mb-3 grid grid-cols-3 gap-2 text-center text-sm">
        <div>
          <p className="font-bold text-yazi-2">Son</p>
          <p className="font-extrabold">{tl(kayitlar[0].price)}</p>
        </div>
        <div>
          <p className="font-bold text-yazi-2">En düşük</p>
          <p className="font-extrabold text-vurgu">{tl(enDusuk)}</p>
        </div>
        <div>
          <p className="font-bold text-yazi-2">Ortalama</p>
          <p className="font-extrabold">{tl(ortalama)}</p>
        </div>
      </div>
      {enDusukKayit.store && (
        <p className="mb-2 text-xs font-semibold text-yazi-2">En ucuz: {enDusukKayit.store} ({tarihKisa(enDusukKayit.recordedOn)})</p>
      )}
      <ul className="flex flex-col">
        {kayitlar.slice(0, 6).map((k) => (
          <li key={k.id} className="flex justify-between border-t border-zemin py-1.5 text-sm">
            <span className="text-yazi-2">
              {tarihKisa(k.recordedOn)}
              {k.store ? ` · ${k.store}` : ""}
            </span>
            <span className="font-bold">{tl(k.price)}</span>
          </li>
        ))}
      </ul>
    </Kart>
  );
}

async function UrunIcerigi({
  params,
  searchParams,
}: {
  params: PageProps<"/kiler/[id]">["params"];
  searchParams: PageProps<"/kiler/[id]">["searchParams"];
}) {
  const { id } = await params;
  const { mevcut } = await searchParams;
  const veri = await getKilerUrunu(id);
  if (!veri) notFound();
  const { aile } = await getAileliOturum();
  const { urun, partiler } = veri;
  const bugun = bugunTR();
  const azalan = urun.minQuantity > 0 && urun.quantity <= urun.minQuantity;

  return (
    <div className="flex flex-col gap-4">
      {mevcut === "1" && (
        <p className="rounded-2xl bg-vurgu/15 px-4 py-3 text-sm font-bold text-vurgu">
          Bu ürün zaten kilerinde. Yeni aldıysan aşağıdan stok ekle.
        </p>
      )}

      <div className="flex items-center gap-4">
        <UrunGorseli url={urun.imageUrl} kategoriKodu={urun.category} boyut={72} />
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold leading-tight">{urun.name}</h1>
          <p className="font-semibold text-yazi-2">
            {urun.brand ? `${urun.brand} · ` : ""}
            {kategori(urun.category).ad}
            {urun.isMedicine ? " · 💊 İlaç dolabı" : ""}
          </p>
        </div>
      </div>

      <Kart>
        <p className="text-center text-sm font-bold text-yazi-2">Evde</p>
        <StokKontrol id={urun.id} miktar={urun.quantity} birim={urun.unit} />
        {azalan && (
          <p className="mt-3 text-center text-sm font-bold text-vurgu">
            Azaldı: uyarı sınırı {miktarMetni(urun.minQuantity, urun.unit)}
          </p>
        )}
        <div className="mt-4">
          <ListeyeEkleButonu id={urun.id} />
        </div>
      </Kart>

      <Kart>
        <p className="mb-3 font-extrabold">Stok ekle</p>
        <StokEkleFormu id={urun.id} />
      </Kart>

      {partiler.length > 0 && (
        <Kart>
          <p className="mb-1 font-extrabold">Evdeki paketler</p>
          <p className="mb-3 text-sm font-semibold text-yazi-2">
            Azaltınca önce SKT&apos;si en yakın olan kullanılır.
          </p>
          <ul className="flex flex-col gap-2">
            {partiler.map((p) => {
              const skt = sktDurumu(p.expiresOn, bugun);
              return (
                <li key={p.id} className="flex items-center gap-3 rounded-2xl bg-zemin px-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="font-extrabold">{miktarMetni(p.quantity, urun.unit)}</p>
                    <p
                      className={`text-sm font-bold ${
                        skt.tur === "gecti" || skt.tur === "yakin" ? "text-vurgu" : "text-yazi-2"
                      }`}
                    >
                      {skt.tur === "yok" ? "SKT yok" : skt.metin}
                    </p>
                  </div>
                  <PartiButonlari partiId={p.id} />
                </li>
              );
            })}
          </ul>
        </Kart>
      )}

      <Suspense fallback={null}>
        <FiyatGecmisi urunId={urun.id} birim={urun.unit} />
      </Suspense>

      {urun.note && (
        <Kart>
          <p className="text-sm font-bold text-yazi-2">Not</p>
          <p className="font-semibold">{urun.note}</p>
        </Kart>
      )}

      <DuzenleFormu urun={urun} familyId={aile.id} />
    </div>
  );
}
