"use client";

import { useState } from "react";
import type { Garanti } from "@/lib/finans";
import { tl } from "@/lib/cuzdan-sabitler";
import { tarihKisa } from "@/lib/kiler-sabitler";
import { Etiket, Girdi, Kart } from "@/components/ui";
import { EylemFormu } from "@/components/eylem-formu";
import { garantiKaydet, kayitSil } from "../finans-actions";

function kalanMetni(gun: number) {
  if (gun < 0) return "Garanti bitti";
  if (gun <= 30) return `${gun} gün kaldı`;
  const ay = Math.floor(gun / 30.44);
  return ay >= 12 ? `${Math.floor(ay / 12)} yıl ${ay % 12 ? `${ay % 12} ay ` : ""}kaldı` : `${ay} ay kaldı`;
}

export function GarantiListesi({ garantiler, bugun }: { garantiler: Garanti[]; bugun: string }) {
  const [acik, setAcik] = useState<string | null>(garantiler.length ? null : "yeni");
  const devam = garantiler.filter((g) => g.kalanGun >= 0);
  const biten = garantiler.filter((g) => g.kalanGun < 0);
  const secili = garantiler.find((g) => g.id === acik);

  return (
    <div className="flex flex-col gap-4">
      {acik ? (
        <Kart key={acik}>
          <GarantiFormu garanti={secili} bugun={bugun} kapat={() => setAcik(null)} />
        </Kart>
      ) : (
        <button type="button" onClick={() => setAcik("yeni")} className="rounded-2xl bg-vurgu px-4 py-3.5 font-extrabold text-zemin">
          + Garanti ekle
        </button>
      )}
      {[
        ["Garantisi devam eden", devam],
        ["Garantisi biten", biten],
      ].map(([baslik, liste]) =>
        (liste as Garanti[]).length ? (
          <section key={baslik as string}>
            <h2 className="mb-2 px-1 text-sm font-extrabold text-yazi-2">{baslik as string}</h2>
            <ul className="flex flex-col gap-2">
              {(liste as Garanti[]).map((g) => (
                <li key={g.id}>
                  <button type="button" onClick={() => setAcik(g.id)} className={`flex w-full items-center gap-3 rounded-2xl bg-kart px-4 py-3 text-left ${g.kalanGun < 0 ? "opacity-60" : ""}`}>
                    <span className="text-2xl">🧾</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold">
                        {g.productName}
                        {g.brand ? <span className="font-semibold text-yazi-2"> · {g.brand}</span> : null}
                      </span>
                      <span className="block text-xs font-semibold text-yazi-2">
                        {tarihKisa(g.purchaseDate)} alındı · {tarihKisa(g.bitis)} bitiyor
                        {g.store ? ` · ${g.store}` : ""}
                      </span>
                    </span>
                    <span className={`shrink-0 text-right text-xs font-extrabold ${g.kalanGun >= 0 && g.kalanGun <= 60 ? "text-vurgu" : ""}`}>
                      {kalanMetni(g.kalanGun)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : null,
      )}
    </div>
  );
}

function GarantiFormu({ garanti, bugun, kapat }: { garanti?: Garanti; bugun: string; kapat: () => void }) {
  return (
    <EylemFormu eylem={garantiKaydet} onKapat={kapat} silEylemi={garanti ? () => kayitSil("warranties", garanti.id) : undefined}>
      {garanti && <input type="hidden" name="id" value={garanti.id} />}
      <div>
        <Etiket htmlFor="g-ad">Ürün</Etiket>
        <Girdi id="g-ad" name="ad" defaultValue={garanti?.productName} maxLength={80} placeholder="Çamaşır makinesi" required />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Etiket htmlFor="g-marka">Marka</Etiket>
          <Girdi id="g-marka" name="marka" defaultValue={garanti?.brand ?? ""} maxLength={60} />
        </div>
        <div>
          <Etiket htmlFor="g-magaza">Mağaza</Etiket>
          <Girdi id="g-magaza" name="magaza" defaultValue={garanti?.store ?? ""} maxLength={60} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Etiket htmlFor="g-alis">Alış tarihi</Etiket>
          <Girdi id="g-alis" name="alis" type="date" defaultValue={garanti?.purchaseDate ?? bugun} className="px-3" required />
        </div>
        <div>
          <Etiket htmlFor="g-sure">Garanti (ay)</Etiket>
          <Girdi id="g-sure" name="sure" type="number" min={1} max={240} defaultValue={garanti?.months ?? 24} required />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Etiket htmlFor="g-fiyat">Fiyat (₺)</Etiket>
          <Girdi id="g-fiyat" name="fiyat" inputMode="decimal" defaultValue={garanti?.price ?? ""} />
        </div>
        <div>
          <Etiket htmlFor="g-seri">Seri no</Etiket>
          <Girdi id="g-seri" name="seri" defaultValue={garanti?.serialNo ?? ""} maxLength={60} />
        </div>
      </div>
      <div>
        <Etiket htmlFor="g-not">Not (fatura nerede vb.)</Etiket>
        <Girdi id="g-not" name="not" defaultValue={garanti?.note ?? ""} maxLength={200} />
      </div>
      {garanti?.price ? <p className="text-xs font-semibold text-yazi-2">Fiyat: {tl(garanti.price)}</p> : null}
    </EylemFormu>
  );
}
