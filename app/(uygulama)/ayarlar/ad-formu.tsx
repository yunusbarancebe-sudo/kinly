"use client";

import { useActionState } from "react";
import { Etiket, Girdi, HataMesaji } from "@/components/ui";
import { adiDegistir, type AdDurumu } from "./actions";

const BOS: AdDurumu = {};

export function AdFormu({ mevcutAd }: { mevcutAd: string | null }) {
  const [durum, gonder, bekliyor] = useActionState(adiDegistir, BOS);

  return (
    <form action={gonder} className="flex flex-col gap-3">
      <div>
        <Etiket htmlFor="ad">Adın (ailende böyle görünür)</Etiket>
        <div className="flex gap-2">
          <Girdi
            id="ad"
            name="ad"
            defaultValue={mevcutAd ?? ""}
            maxLength={40}
            autoComplete="given-name"
            required
          />
          <button
            type="submit"
            disabled={bekliyor}
            className="shrink-0 rounded-2xl bg-vurgu px-4 font-extrabold text-zemin transition active:scale-[0.98] disabled:opacity-60"
          >
            {bekliyor ? "…" : "Kaydet"}
          </button>
        </div>
      </div>
      {durum.tamam && !bekliyor && (
        <p className="text-sm font-bold text-yazi-2">Adın güncellendi.</p>
      )}
      <HataMesaji>{durum.hata}</HataMesaji>
    </form>
  );
}
