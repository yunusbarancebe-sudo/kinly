import type { Metadata } from "next";
import { Suspense } from "react";
import { getAnaliz } from "@/lib/analiz";
import { ayAdi, cuzdanKategori, tl } from "@/lib/cuzdan-sabitler";
import { GeriBaslik } from "@/components/geri-baslik";
import { Kart } from "@/components/ui";

export const metadata: Metadata = { title: "Analiz · kinly" };

export default function AnalizSayfasi() {
  return (
    <>
      <GeriBaslik href="/cuzdan" baslik="Analiz" alt="Son 6 ay, kategori karşılaştırması, israf" />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-kart" />}>
        <Icerik />
      </Suspense>
    </>
  );
}

async function Icerik() {
  const a = await getAnaliz();
  const enBuyuk = Math.max(1, ...a.aylar.flatMap((x) => [x.gelir, x.gider]));
  const gecenAyAdi = ayAdi(a.aylar[a.aylar.length - 2].ay).split(" ")[0];

  return (
    <div className="flex flex-col gap-4">
      <Kart>
        <p className="mb-1 font-extrabold">Son 6 ay</p>
        <p className="mb-4 flex gap-4 text-xs font-bold text-yazi-2">
          <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-yazi" />Gelir</span>
          <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-vurgu" />Gider</span>
        </p>
        <div className="flex h-44 items-end justify-between gap-2" role="img" aria-label="Son 6 ayın gelir ve gider grafiği">
          {a.aylar.map((x) => (
            <div key={x.ay} className="flex flex-1 flex-col items-center gap-1.5">
              <div className="flex h-36 w-full items-end justify-center gap-1">
                <div className="w-1/2 max-w-4 rounded-t-md bg-yazi" style={{ height: `${(x.gelir / enBuyuk) * 100}%` }} title={`Gelir ${tl(x.gelir, true)}`} />
                <div className="w-1/2 max-w-4 rounded-t-md bg-vurgu" style={{ height: `${(x.gider / enBuyuk) * 100}%` }} title={`Gider ${tl(x.gider, true)}`} />
              </div>
              <span className={`text-[11px] font-bold ${x.ay === a.buAy ? "text-vurgu" : "text-yazi-2"}`}>
                {ayAdi(x.ay).slice(0, 3)}
              </span>
            </div>
          ))}
        </div>
        <table className="mt-4 w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-yazi-2">
              <th className="py-1 font-bold">Ay</th>
              <th className="py-1 text-right font-bold">Gelir</th>
              <th className="py-1 text-right font-bold">Gider</th>
              <th className="py-1 text-right font-bold">Fark</th>
            </tr>
          </thead>
          <tbody>
            {[...a.aylar].reverse().map((x) => (
              <tr key={x.ay} className="border-t border-zemin">
                <td className="py-1.5 font-bold">{ayAdi(x.ay)}</td>
                <td className="py-1.5 text-right">{tl(x.gelir, true)}</td>
                <td className="py-1.5 text-right">{tl(x.gider, true)}</td>
                <td className={`py-1.5 text-right font-bold ${x.gelir - x.gider < 0 ? "text-vurgu" : ""}`}>{tl(x.gelir - x.gider, true)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-sm font-semibold text-yazi-2">Bu ay günlük ortalama harcama: <b className="text-yazi">{tl(a.gunlukOrtalama, true)}</b></p>
      </Kart>

      {a.kategoriler.length > 0 && (
        <Kart>
          <p className="mb-3 font-extrabold">Bu ay vs {gecenAyAdi}</p>
          <ul className="flex flex-col gap-2.5">
            {a.kategoriler.map((k) => {
              const fark = k.buAy - k.gecenAy;
              const yuzde = k.gecenAy > 0 ? Math.round((fark / k.gecenAy) * 100) : null;
              const kat = cuzdanKategori(k.kod);
              return (
                <li key={k.kod} className="flex items-center justify-between gap-3 text-sm">
                  <span className="font-bold">{kat.emoji} {kat.ad}</span>
                  <span className="text-right">
                    <b>{tl(k.buAy, true)}</b>
                    <span className="text-yazi-2"> · önce {tl(k.gecenAy, true)}</span>
                    {yuzde !== null && yuzde !== 0 && (
                      <span className={`ml-1.5 font-extrabold ${yuzde > 0 ? "text-vurgu" : ""}`}>
                        {yuzde > 0 ? "▲" : "▼"}%{Math.abs(yuzde)}
                      </span>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </Kart>
      )}

      <Kart>
        <p className="font-extrabold">🗑️ İsraf raporu (son 30 gün)</p>
        {a.israf.kalemler.length === 0 ? (
          <p className="mt-2 text-sm font-semibold text-yazi-2">
            Harika, son 30 günde atılan ürün yok. (Kilerde &quot;Bozuldu / attım&quot; dediğin ürünler burada görünür.)
          </p>
        ) : (
          <>
            {a.israf.toplamTutar > 0 && (
              <p className="mt-2 text-2xl font-extrabold text-vurgu">~{tl(a.israf.toplamTutar, true)}</p>
            )}
            <ul className="mt-3 flex flex-col gap-2">
              {a.israf.kalemler.map((k) => (
                <li key={k.ad} className="flex justify-between gap-3 text-sm">
                  <span className="font-bold">{k.ad}</span>
                  <span className="text-yazi-2">
                    {k.adet} kez{k.tahminiTutar ? ` · ~${tl(k.tahminiTutar, true)}` : ""}
                  </span>
                </li>
              ))}
            </ul>
            {a.israf.tutarBilinmeyen > 0 && (
              <p className="mt-3 text-xs font-semibold text-yazi-2">
                Bazı ürünlerin fiyatı bilinmiyor. Ürün sayfasında stok eklerken fiyat da girersen tutar hesaplanır.
              </p>
            )}
          </>
        )}
      </Kart>
    </div>
  );
}
