"use client";

import { useActionState, useState } from "react";
import { AnaButon, Etiket, Girdi, HataMesaji, Kart } from "@/components/ui";
import { aileKur, aileyeKatil, type AileFormDurumu } from "./actions";

const BOS: AileFormDurumu = {};

export function AileFormlari() {
  const [sekme, setSekme] = useState<"kur" | "katil">("kur");

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-kart p-1">
        <SekmeButonu aktif={sekme === "kur"} onClick={() => setSekme("kur")}>
          Yeni aile kur
        </SekmeButonu>
        <SekmeButonu aktif={sekme === "katil"} onClick={() => setSekme("katil")}>
          Davetle katıl
        </SekmeButonu>
      </div>
      <Kart>{sekme === "kur" ? <KurFormu /> : <KatilFormu />}</Kart>
    </div>
  );
}

function SekmeButonu({
  aktif,
  onClick,
  children,
}: {
  aktif: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={aktif}
      className={`rounded-xl px-3 py-2.5 text-sm font-extrabold transition ${
        aktif ? "bg-zemin text-yazi" : "text-yazi-2"
      }`}
    >
      {children}
    </button>
  );
}

function AdAlani() {
  return (
    <div>
      <Etiket htmlFor="ad">Adın</Etiket>
      <Girdi id="ad" name="ad" autoComplete="given-name" maxLength={40} placeholder="Örn. Ayşe" required />
    </div>
  );
}

function KurFormu() {
  const [durum, gonder, bekliyor] = useActionState(aileKur, BOS);
  return (
    <form action={gonder} className="flex flex-col gap-4">
      <p className="text-sm text-yazi-2">
        Aileyi sen kur, sonra Ayarlar&apos;daki davet kodunu eşinle paylaş.
      </p>
      <AdAlani />
      <div>
        <Etiket htmlFor="aileAdi">Aile adı</Etiket>
        <Girdi id="aileAdi" name="aileAdi" maxLength={60} placeholder="Örn. Yıldız ailesi" required />
      </div>
      <HataMesaji>{durum.hata}</HataMesaji>
      <AnaButon type="submit" disabled={bekliyor}>
        {bekliyor ? "Kuruluyor…" : "Aileyi kur"}
      </AnaButon>
    </form>
  );
}

function KatilFormu() {
  const [durum, gonder, bekliyor] = useActionState(aileyeKatil, BOS);
  return (
    <form action={gonder} className="flex flex-col gap-4">
      <p className="text-sm text-yazi-2">
        Aileyi kuran kişi Ayarlar sayfasından 8 haneli davet kodunu sana göndersin.
      </p>
      <AdAlani />
      <div>
        <Etiket htmlFor="kod">Davet kodu</Etiket>
        <Girdi
          id="kod"
          name="kod"
          autoCapitalize="characters"
          autoComplete="off"
          maxLength={12}
          placeholder="ABCD2345"
          className="text-center text-xl uppercase tracking-[0.3em]"
          required
        />
      </div>
      <HataMesaji>{durum.hata}</HataMesaji>
      <AnaButon type="submit" disabled={bekliyor}>
        {bekliyor ? "Katılınıyor…" : "Aileye katıl"}
      </AnaButon>
    </form>
  );
}
