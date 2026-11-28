"use client";

import { useActionState, useState, useTransition } from "react";
import type { KilerUrunu } from "@/lib/kiler";
import { adimMiktari, miktarMetni } from "@/lib/kiler-sabitler";
import { AnaButon, Etiket, Girdi, HataMesaji, Kart } from "@/components/ui";
import {
  partiyiKaldir,
  stokArttir,
  stokDus,
  stokEkle,
  urunGuncelle,
  urunSil,
  type FormDurumu,
} from "../actions";
import { UrunAlanlari } from "../urun-alanlari";
import { kilerdenListeyeEkle } from "../../alisveris/actions";
import { FotoYukle } from "@/components/foto-yukle";

const BOS: FormDurumu = {};

// Büyük +/− kontrolü. "−" = kullandım; altta "bozuldu, attım" seçeneği.
export function StokKontrol({ id, miktar, birim }: { id: string; miktar: number; birim: string }) {
  const adim = adimMiktari(birim);
  const [bekliyor, start] = useTransition();
  const [hata, setHata] = useState<string | null>(null);

  const dus = (neden: "consume" | "waste") =>
    start(async () => {
      setHata(await stokDus(id, Math.min(adim, miktar), neden));
    });

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex w-full items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => dus("consume")}
          disabled={bekliyor || miktar <= 0}
          aria-label={`${adim} azalt (kullandım)`}
          className="h-16 w-16 shrink-0 rounded-2xl bg-zemin text-3xl font-extrabold text-yazi transition active:scale-95 disabled:opacity-40"
        >
          −
        </button>
        <p className={`text-center text-3xl font-extrabold ${bekliyor ? "opacity-50" : ""}`} aria-live="polite">
          {miktarMetni(miktar, birim)}
        </p>
        <button
          type="button"
          onClick={() => start(() => stokArttir(id, adim))}
          disabled={bekliyor}
          aria-label={`${adim} arttır`}
          className="h-16 w-16 shrink-0 rounded-2xl bg-vurgu text-3xl font-extrabold text-zemin transition active:scale-95 disabled:opacity-40"
        >
          +
        </button>
      </div>
      {miktar > 0 && (
        <button
          type="button"
          onClick={() => dus("waste")}
          disabled={bekliyor}
          className="text-sm font-bold text-yazi-2 underline underline-offset-4 disabled:opacity-50"
        >
          Bozuldu / attım (−{adim})
        </button>
      )}
      {hata && <HataMesaji>{hata}</HataMesaji>}
    </div>
  );
}

export function ListeyeEkleButonu({ id }: { id: string }) {
  const [bekliyor, start] = useTransition();
  const [sonuc, setSonuc] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        disabled={bekliyor || sonuc === "ok"}
        onClick={() =>
          start(async () => {
            const hata = await kilerdenListeyeEkle(id);
            setSonuc(hata ?? "ok");
          })
        }
        className="w-full rounded-2xl border-2 border-yazi-2/30 px-5 py-3 font-extrabold text-yazi transition active:scale-[0.98] disabled:opacity-70"
      >
        {sonuc === "ok" ? "✓ Alışveriş listesinde" : bekliyor ? "Ekleniyor…" : "🛒 Alışveriş listesine ekle"}
      </button>
      {sonuc && sonuc !== "ok" && <HataMesaji>{sonuc}</HataMesaji>}
    </div>
  );
}

export function StokEkleFormu({ id }: { id: string }) {
  // React, işlem bitince formu kendiliğinden temizler.
  const [durum, gonder, bekliyor] = useActionState(stokEkle, BOS);

  return (
    <form action={gonder} className="flex flex-col gap-3">
      <input type="hidden" name="id" value={id} />
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Etiket htmlFor="ekle-miktar">Miktar</Etiket>
          <Girdi id="ekle-miktar" name="miktar" inputMode="decimal" defaultValue="1" required />
        </div>
        <div>
          <Etiket htmlFor="ekle-skt">SKT (varsa)</Etiket>
          <Girdi id="ekle-skt" name="skt" type="date" className="px-3" />
        </div>
        <div>
          <Etiket htmlFor="ekle-fiyat">Birim fiyat ₺ (isteğe bağlı)</Etiket>
          <Girdi id="ekle-fiyat" name="fiyat" inputMode="decimal" placeholder="Örn. 42,50" />
        </div>
        <div>
          <Etiket htmlFor="ekle-magaza">Mağaza</Etiket>
          <Girdi id="ekle-magaza" name="magaza" maxLength={60} placeholder="Örn. BİM" />
        </div>
      </div>
      <HataMesaji>{durum.hata}</HataMesaji>
      {durum.tamam && !bekliyor && <p className="text-sm font-bold text-yazi-2">Eklendi ✓</p>}
      <AnaButon type="submit" disabled={bekliyor}>
        {bekliyor ? "Ekleniyor…" : "Stoka ekle"}
      </AnaButon>
    </form>
  );
}

export function PartiButonlari({ partiId }: { partiId: string }) {
  const [bekliyor, start] = useTransition();
  return (
    <div className="flex shrink-0 gap-1.5">
      <button
        type="button"
        disabled={bekliyor}
        onClick={() => start(async () => void (await partiyiKaldir(partiId, "consume")))}
        className="rounded-xl bg-kart px-3 py-2 text-xs font-extrabold text-yazi disabled:opacity-50"
      >
        Bitti
      </button>
      <button
        type="button"
        disabled={bekliyor}
        onClick={() => {
          if (confirm("Bu paket bozuldu/atıldı olarak kaydedilsin mi? (İsraf raporuna yansır)")) {
            start(async () => void (await partiyiKaldir(partiId, "waste")));
          }
        }}
        className="rounded-xl bg-vurgu/20 px-3 py-2 text-xs font-extrabold text-vurgu disabled:opacity-50"
      >
        Attım
      </button>
    </div>
  );
}

export function DuzenleFormu({ urun, familyId }: { urun: KilerUrunu; familyId: string }) {
  const [durum, gonder, bekliyor] = useActionState(urunGuncelle, BOS);
  const [siliniyor, startSil] = useTransition();

  return (
    <details className="group">
      <summary className="cursor-pointer list-none rounded-2xl bg-kart px-5 py-4 font-extrabold marker:hidden">
        ✏️ Ürünü düzenle
      </summary>
      <Kart className="mt-2">
        <form action={gonder} className="flex flex-col gap-4">
          <input type="hidden" name="id" value={urun.id} />
          <FotoYukle familyId={familyId} mevcut={urun.imageUrl} />
          <UrunAlanlari
            v={{
              ad: urun.name,
              marka: urun.brand ?? "",
              barkod: urun.barcode ?? "",
              kategori: urun.category,
              birim: urun.unit,
              minMiktar: urun.minQuantity,
              ilac: urun.isMedicine,
              not: urun.note ?? "",
            }}
          />
          <HataMesaji>{durum.hata}</HataMesaji>
          {durum.tamam && !bekliyor && <p className="text-sm font-bold text-yazi-2">Kaydedildi.</p>}
          <AnaButon type="submit" disabled={bekliyor}>
            {bekliyor ? "Kaydediliyor…" : "Kaydet"}
          </AnaButon>
        </form>
        <button
          type="button"
          disabled={siliniyor}
          onClick={() => {
            if (confirm(`"${urun.name}" kilerden tamamen silinsin mi? Bu geri alınamaz.`)) {
              startSil(() => urunSil(urun.id));
            }
          }}
          className="mt-4 w-full rounded-2xl px-5 py-3 font-bold text-vurgu disabled:opacity-50"
        >
          {siliniyor ? "Siliniyor…" : "Ürünü sil"}
        </button>
      </Kart>
    </details>
  );
}
