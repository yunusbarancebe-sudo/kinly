"use client";

import { useActionState, useState, useTransition } from "react";
import type { Islem } from "@/lib/cuzdan";
import {
  GELIR_KATEGORILERI,
  GIDER_KATEGORILERI,
  ODEME_SEKILLERI,
  type IslemTuru,
} from "@/lib/cuzdan-sabitler";
import { AnaButon, Etiket, Girdi, HataMesaji, Kart } from "@/components/ui";
import { islemEkle, islemGuncelle, islemSil, type IslemDurumu } from "./actions";

const BOS: IslemDurumu = {};

export function IslemFormu({
  baslangicTuru,
  bugun,
  islem,
}: {
  baslangicTuru: IslemTuru;
  bugun: string;
  islem?: Islem;
}) {
  const [tur, setTur] = useState<IslemTuru>(islem?.kind ?? baslangicTuru);
  const kategoriler = tur === "income" ? GELIR_KATEGORILERI : GIDER_KATEGORILERI;
  const [kategori, setKategori] = useState<string>(islem?.category ?? kategoriler[0].kod);
  const [odeme, setOdeme] = useState<string>(islem?.paymentMethod ?? "kart");
  const [durum, gonder, bekliyor] = useActionState(islem ? islemGuncelle : islemEkle, BOS);
  const [siliniyor, startSil] = useTransition();

  const turDegistir = (yeni: IslemTuru) => {
    setTur(yeni);
    setKategori((yeni === "income" ? GELIR_KATEGORILERI : GIDER_KATEGORILERI)[0].kod);
  };

  return (
    <form action={gonder} className="flex flex-col gap-4">
      {islem && <input type="hidden" name="id" value={islem.id} />}
      <input type="hidden" name="tur" value={tur} />
      <input type="hidden" name="kategori" value={kategori} />
      {tur === "expense" && <input type="hidden" name="odeme" value={odeme} />}

      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-kart p-1">
        {(
          [
            ["expense", "− Harcama"],
            ["income", "+ Gelir"],
          ] as [IslemTuru, string][]
        ).map(([kod, ad]) => (
          <button
            key={kod}
            type="button"
            onClick={() => turDegistir(kod)}
            aria-pressed={tur === kod}
            className={`rounded-xl px-3 py-2.5 text-sm font-extrabold transition ${tur === kod ? "bg-zemin text-yazi" : "text-yazi-2"}`}
          >
            {ad}
          </button>
        ))}
      </div>

      <Kart className="flex flex-col gap-4">
        <div>
          <Etiket htmlFor="tutar">Tutar (₺)</Etiket>
          <Girdi
            id="tutar"
            name="tutar"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0"
            defaultValue={islem ? String(islem.amount).replace(".", ",") : ""}
            className="text-center text-3xl font-extrabold"
            autoFocus={!islem}
            required
          />
        </div>

        <fieldset>
          <legend className="mb-1.5 text-sm font-bold text-yazi-2">Kategori</legend>
          <div className="grid grid-cols-3 gap-2">
            {kategoriler.map((k) => (
              <button
                key={k.kod}
                type="button"
                onClick={() => setKategori(k.kod)}
                aria-pressed={kategori === k.kod}
                className={`flex flex-col items-center gap-1 rounded-2xl px-1 py-2.5 text-xs font-bold transition ${
                  kategori === k.kod ? "bg-vurgu text-zemin" : "bg-zemin text-yazi"
                }`}
              >
                <span className="text-xl" aria-hidden="true">
                  {k.emoji}
                </span>
                <span className="leading-tight">{k.ad}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Etiket htmlFor="tarih">Tarih</Etiket>
            <Girdi id="tarih" name="tarih" type="date" defaultValue={islem?.occurredOn ?? bugun} className="px-3" required />
          </div>
          {tur === "expense" && (
            <fieldset>
              <legend className="mb-1.5 text-sm font-bold text-yazi-2">Ödeme</legend>
              <div className="flex gap-1 rounded-2xl bg-zemin p-1">
                {ODEME_SEKILLERI.map((o) => (
                  <button
                    key={o.kod}
                    type="button"
                    onClick={() => setOdeme(o.kod)}
                    aria-pressed={odeme === o.kod}
                    className={`flex-1 rounded-xl py-2.5 text-xs font-extrabold ${odeme === o.kod ? "bg-kart text-yazi" : "text-yazi-2"}`}
                  >
                    {o.ad === "Havale/EFT" ? "Havale" : o.ad}
                  </button>
                ))}
              </div>
            </fieldset>
          )}
        </div>

        <div>
          <Etiket htmlFor="not">Açıklama (isteğe bağlı)</Etiket>
          <Girdi
            id="not"
            name="not"
            maxLength={200}
            defaultValue={islem?.note ?? ""}
            placeholder={tur === "income" ? "Örn. Kasım maaşı" : "Örn. Haftalık market"}
          />
        </div>

        <HataMesaji>{durum.hata}</HataMesaji>
        <AnaButon type="submit" disabled={bekliyor}>
          {bekliyor ? "Kaydediliyor…" : islem ? "Kaydet" : tur === "income" ? "Geliri kaydet" : "Harcamayı kaydet"}
        </AnaButon>
      </Kart>

      {islem && (
        <button
          type="button"
          disabled={siliniyor}
          onClick={() => {
            if (confirm("Bu kayıt silinsin mi? Geri alınamaz.")) {
              startSil(() => islemSil(islem.id, islem.occurredOn.slice(0, 7)));
            }
          }}
          className="rounded-2xl px-5 py-3 font-bold text-vurgu disabled:opacity-50"
        >
          {siliniyor ? "Siliniyor…" : "Kaydı sil"}
        </button>
      )}
    </form>
  );
}
