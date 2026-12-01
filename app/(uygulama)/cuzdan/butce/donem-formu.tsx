"use client";

import { useActionState, useState } from "react";
import { donemEtiketi, ayAdi, tarihinDonemi } from "@/lib/cuzdan-sabitler";
import { AnaButon, HataMesaji, Kart, Secim } from "@/components/ui";
import { donemGunuKaydet, type DonemDurumu } from "../actions";

const BOS: DonemDurumu = {};

export function DonemFormu({ gun, bugun }: { gun: number; bugun: string }) {
  const [durum, gonder, bekliyor] = useActionState(donemGunuKaydet, BOS);
  const [secili, setSecili] = useState(gun);
  const ornekAy = tarihinDonemi(bugun, secili);

  return (
    <form action={gonder} id="donem" className="scroll-mt-4">
      <Kart>
        <label htmlFor="gun" className="font-extrabold">
          📆 Cüzdan ayı ne zaman başlasın?
        </label>
        <p className="mt-1 text-sm font-semibold text-yazi-2">
          Maaşın hangi gün yatıyorsa onu seç. Ay o günden itibaren sayılır.
        </p>
        <Secim id="gun" name="gun" value={secili} onChange={(e) => setSecili(Number(e.target.value))} className="mt-3">
          <option value={1}>Ayın 1. günü (takvim ayı)</option>
          {Array.from({ length: 30 }, (_, i) => i + 2).map((g) => (
            <option key={g} value={g}>
              Ayın {g}. günü{g >= 29 ? " (kısa aylarda son gün)" : ""}
            </option>
          ))}
        </Secim>
        <p className="mt-3 rounded-2xl bg-zemin/60 px-4 py-3 text-sm font-bold">
          Bu dönem: <span className="text-vurgu">{ayAdi(ornekAy)}</span> · {donemEtiketi(ornekAy, secili)}
        </p>
        <HataMesaji>{durum.hata}</HataMesaji>
        {durum.tamam && !bekliyor && secili === gun && (
          <p className="mt-2 text-center text-sm font-bold text-yazi-2">Kaydedildi ✓</p>
        )}
        <AnaButon type="submit" disabled={bekliyor || secili === gun} className="mt-3">
          {bekliyor ? "Kaydediliyor…" : "Kaydet"}
        </AnaButon>
      </Kart>
    </form>
  );
}
