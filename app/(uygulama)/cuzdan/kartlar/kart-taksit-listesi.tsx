"use client";

import { useState } from "react";
import type { Kart as KrediKarti, Taksit } from "@/lib/finans";
import { ayAdi, ayKaydir, cuzdanKategori, GIDER_KATEGORILERI, tl } from "@/lib/cuzdan-sabitler";
import { Etiket, Girdi, Kart, Secim } from "@/components/ui";
import { IlerlemeCubugu } from "@/components/ilerleme-cubugu";
import { EylemFormu } from "@/components/eylem-formu";
import { kartKaydet, kayitSil, taksitKaydet } from "../finans-actions";

type Acik = { tur: "kart" | "taksit"; id?: string } | null;

export function KartTaksitListesi({
  kartlar,
  taksitler,
  buAy,
}: {
  kartlar: KrediKarti[];
  taksitler: Taksit[];
  buAy: string;
}) {
  const [acik, setAcik] = useState<Acik>(null);
  const aktif = taksitler.filter((t) => t.kalanSayi > 0 || t.buAyVar);
  const biten = taksitler.filter((t) => !(t.kalanSayi > 0 || t.buAyVar));
  const buAyToplam = taksitler.filter((t) => t.buAyVar).reduce((s, t) => s + t.aylik, 0);
  const kalanToplam = aktif.reduce((s, t) => s + t.kalanTutar, 0);
  const sonrakiAy = ayKaydir(buAy, 1);
  const sonrakiToplam = taksitler
    .filter((t) => t.kalanSayi > 0 && t.firstMonth <= sonrakiAy)
    .reduce((s, t) => s + t.aylik, 0);
  const kapat = () => setAcik(null);

  return (
    <div className="flex flex-col gap-4">
      <Kart>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div>
            <p className="text-xs font-bold text-yazi-2">{ayAdi(buAy).split(" ")[0]} taksiti</p>
            <p className="text-lg font-extrabold text-vurgu">{tl(buAyToplam, true)}</p>
          </div>
          <div>
            <p className="text-xs font-bold text-yazi-2">Gelecek ay</p>
            <p className="text-lg font-extrabold">{tl(sonrakiToplam, true)}</p>
          </div>
          <div>
            <p className="text-xs font-bold text-yazi-2">Kalan borç</p>
            <p className="text-lg font-extrabold">{tl(kalanToplam, true)}</p>
          </div>
        </div>
      </Kart>

      <div className="grid grid-cols-2 gap-3">
        <button type="button" onClick={() => setAcik({ tur: "taksit" })} className="rounded-2xl bg-vurgu px-3 py-3 font-extrabold text-zemin">
          + Taksit
        </button>
        <button type="button" onClick={() => setAcik({ tur: "kart" })} className="rounded-2xl border-2 border-yazi-2/30 px-3 py-3 font-extrabold">
          + Kart
        </button>
      </div>

      {acik?.tur === "kart" && (
        <Kart key={`k-${acik.id ?? "yeni"}`}>
          <KartFormu kart={kartlar.find((k) => k.id === acik.id)} kapat={kapat} />
        </Kart>
      )}
      {acik?.tur === "taksit" && (
        <Kart key={`t-${acik.id ?? "yeni"}`}>
          <TaksitFormu taksit={taksitler.find((t) => t.id === acik.id)} kartlar={kartlar} buAy={buAy} kapat={kapat} />
        </Kart>
      )}

      {kartlar.length > 0 && (
        <section>
          <h2 className="mb-2 px-1 text-sm font-extrabold text-yazi-2">Kartlar</h2>
          <ul className="flex flex-col gap-2">
            {kartlar.map((k) => {
              const kartTaksit = taksitler.filter((t) => t.cardId === k.id && t.buAyVar).reduce((s, t) => s + t.aylik, 0);
              return (
                <li key={k.id}>
                  <button type="button" onClick={() => setAcik({ tur: "kart", id: k.id })} className="flex w-full items-center gap-3 rounded-2xl bg-kart px-4 py-3 text-left">
                    <span className="text-2xl">💳</span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold">{k.name}</span>
                      <span className="block text-xs font-semibold text-yazi-2">
                        {k.statementDay ? `Kesim ${k.statementDay}` : ""}
                        {k.statementDay && k.dueDay ? " · " : ""}
                        {k.dueDay ? `Son ödeme ${k.dueDay}` : ""}
                        {k.limit ? ` · Limit ${tl(k.limit, true)}` : ""}
                      </span>
                    </span>
                    {kartTaksit > 0 && <span className="text-sm font-extrabold text-vurgu">{tl(kartTaksit, true)}/ay</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {aktif.length > 0 && <TaksitGrubu baslik="Devam eden taksitler" liste={aktif} kartlar={kartlar} sec={(id) => setAcik({ tur: "taksit", id })} />}
      {biten.length > 0 && <TaksitGrubu baslik="Biten / başlamamış" liste={biten} kartlar={kartlar} sec={(id) => setAcik({ tur: "taksit", id })} />}

      {taksitler.length === 0 && kartlar.length === 0 && (
        <div className="rounded-3xl bg-kart p-6 text-center">
          <p className="text-4xl">💳</p>
          <p className="mt-2 font-extrabold">Henüz taksit yok</p>
          <p className="mt-1 text-sm font-semibold text-yazi-2">Taksitli aldığın şeyleri ekle; her ay ne kadar ödeyeceğini kinly hesaplasın.</p>
        </div>
      )}
    </div>
  );
}

function TaksitGrubu({ baslik, liste, kartlar, sec }: { baslik: string; liste: Taksit[]; kartlar: KrediKarti[]; sec: (id: string) => void }) {
  return (
    <section>
      <h2 className="mb-2 px-1 text-sm font-extrabold text-yazi-2">{baslik}</h2>
      <ul className="flex flex-col gap-2">
        {liste.map((t) => (
          <li key={t.id}>
            <button type="button" onClick={() => sec(t.id)} className="w-full rounded-2xl bg-kart px-4 py-3 text-left">
              <div className="flex items-center justify-between gap-3">
                <span className="min-w-0">
                  <span className="block truncate font-bold">
                    {cuzdanKategori(t.category).emoji} {t.name}
                  </span>
                  <span className="block text-xs font-semibold text-yazi-2">
                    {t.odenenSayi}/{t.count} taksit · {tl(t.aylik)}/ay
                    {t.cardId && kartlar.find((k) => k.id === t.cardId) ? ` · ${kartlar.find((k) => k.id === t.cardId)!.name}` : ""}
                  </span>
                </span>
                <span className="shrink-0 text-right text-sm font-extrabold">
                  {t.kalanSayi > 0 ? `${tl(t.kalanTutar, true)} kaldı` : "Bitti ✓"}
                </span>
              </div>
              <div className="mt-2">
                <IlerlemeCubugu oran={t.odenenSayi / t.count} limitli={false} />
              </div>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function KartFormu({ kart, kapat }: { kart?: KrediKarti; kapat: () => void }) {
  return (
    <EylemFormu eylem={kartKaydet} onKapat={kapat} silEylemi={kart ? () => kayitSil("credit_cards", kart.id) : undefined} silOnay="Kart silinsin mi? Taksitler kalır, sadece kart bağlantısı kalkar.">
      {kart && <input type="hidden" name="id" value={kart.id} />}
      <div>
        <Etiket htmlFor="k-ad">Kart adı (numara yazma)</Etiket>
        <Girdi id="k-ad" name="ad" defaultValue={kart?.name} maxLength={40} placeholder="Bonus, Maximum…" required />
      </div>
      <div className="grid grid-cols-3 gap-2">
        <div>
          <Etiket htmlFor="k-kesim">Kesim günü</Etiket>
          <Girdi id="k-kesim" name="kesim" type="number" min={1} max={31} defaultValue={kart?.statementDay ?? ""} />
        </div>
        <div>
          <Etiket htmlFor="k-son">Son ödeme</Etiket>
          <Girdi id="k-son" name="sonOdeme" type="number" min={1} max={31} defaultValue={kart?.dueDay ?? ""} />
        </div>
        <div>
          <Etiket htmlFor="k-limit">Limit ₺</Etiket>
          <Girdi id="k-limit" name="limit" inputMode="decimal" defaultValue={kart?.limit ?? ""} />
        </div>
      </div>
    </EylemFormu>
  );
}

function TaksitFormu({ taksit, kartlar, buAy, kapat }: { taksit?: Taksit; kartlar: KrediKarti[]; buAy: string; kapat: () => void }) {
  return (
    <EylemFormu eylem={taksitKaydet} onKapat={kapat} silEylemi={taksit ? () => kayitSil("installments", taksit.id) : undefined}>
      {taksit && <input type="hidden" name="id" value={taksit.id} />}
      <div>
        <Etiket htmlFor="t-ad">Ne aldın?</Etiket>
        <Girdi id="t-ad" name="ad" defaultValue={taksit?.name} maxLength={60} placeholder="Buzdolabı" required />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Etiket htmlFor="t-toplam">Toplam (₺)</Etiket>
          <Girdi id="t-toplam" name="toplam" inputMode="decimal" defaultValue={taksit ? String(taksit.total) : ""} required />
        </div>
        <div>
          <Etiket htmlFor="t-sayi">Taksit sayısı</Etiket>
          <Girdi id="t-sayi" name="sayi" type="number" min={1} max={120} defaultValue={taksit?.count ?? 6} required />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Etiket htmlFor="t-ay">İlk taksit ayı</Etiket>
          <Girdi id="t-ay" name="ilkAy" type="month" defaultValue={taksit?.firstMonth ?? buAy} className="px-3" required />
        </div>
        <div>
          <Etiket htmlFor="t-kart">Kart</Etiket>
          <Secim id="t-kart" name="kart" defaultValue={taksit?.cardId ?? ""}>
            <option value="">—</option>
            {kartlar.map((k) => (
              <option key={k.id} value={k.id}>
                {k.name}
              </option>
            ))}
          </Secim>
        </div>
      </div>
      <div>
        <Etiket htmlFor="t-kat">Kategori</Etiket>
        <Secim id="t-kat" name="kategori" defaultValue={taksit?.category ?? "ev"}>
          {GIDER_KATEGORILERI.map((k) => (
            <option key={k.kod} value={k.kod}>
              {k.emoji} {k.ad}
            </option>
          ))}
        </Secim>
      </div>
    </EylemFormu>
  );
}
