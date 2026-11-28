"use client";

import { useActionState } from "react";
import { GIDER_KATEGORILERI } from "@/lib/cuzdan-sabitler";
import { AnaButon, Etiket, Girdi, HataMesaji, Kart } from "@/components/ui";
import { butceKaydet, type ButceDurumu } from "../actions";

const BOS: ButceDurumu = {};

function goster(n: number | undefined) {
  return n ? new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 }).format(n) : "";
}

export function ButceFormu({ familyId, butceler }: { familyId: string; butceler: Record<string, number> }) {
  const [durum, gonder, bekliyor] = useActionState(butceKaydet, BOS);

  return (
    <form action={gonder} className="flex flex-col gap-4">
      <input type="hidden" name="familyId" value={familyId} />

      <Kart>
        <Etiket htmlFor="limit_toplam">🎯 Aylık toplam harcama limiti (₺)</Etiket>
        <Girdi
          id="limit_toplam"
          name="limit_toplam"
          inputMode="decimal"
          defaultValue={goster(butceler.toplam)}
          placeholder="Örn. 40.000"
          className="text-xl font-extrabold"
        />
        <p className="mt-2 text-xs font-semibold text-yazi-2">
          %80&apos;e gelince ve aşılınca Cüzdan&apos;da ve ana sayfada uyarı görürsün.
        </p>
      </Kart>

      <Kart>
        <p className="mb-3 font-extrabold">Kategori limitleri (isteğe bağlı)</p>
        <div className="flex flex-col gap-3">
          {GIDER_KATEGORILERI.map((k) => (
            <div key={k.kod} className="flex items-center gap-3">
              <label htmlFor={`limit_${k.kod}`} className="flex-1 text-sm font-bold">
                {k.emoji} {k.ad}
              </label>
              <Girdi
                id={`limit_${k.kod}`}
                name={`limit_${k.kod}`}
                inputMode="decimal"
                defaultValue={goster(butceler[k.kod])}
                placeholder="—"
                className="w-36 py-2.5 text-right"
              />
            </div>
          ))}
        </div>
      </Kart>

      <HataMesaji>{durum.hata}</HataMesaji>
      {durum.tamam && !bekliyor && <p className="text-center text-sm font-bold text-yazi-2">Limitler kaydedildi ✓</p>}
      <AnaButon type="submit" disabled={bekliyor}>
        {bekliyor ? "Kaydediliyor…" : "Limitleri kaydet"}
      </AnaButon>
    </form>
  );
}
