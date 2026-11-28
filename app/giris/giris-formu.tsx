"use client";

import { useActionState, useState } from "react";
import { AnaButon, Etiket, Girdi, HataMesaji, IkincilButon } from "@/components/ui";
import { kodGonder, koduDogrula, type GirisDurumu } from "./actions";

const BASLANGIC: GirisDurumu = { adim: "eposta", email: "" };

export function GirisFormu() {
  const [durum, gonder, gonderiliyor] = useActionState(kodGonder, BASLANGIC);
  // "Farklı e-posta kullan" denince kod adımından e-posta adımına dönmek için.
  const [epostayiDuzenle, setEpostayiDuzenle] = useState(false);
  // Her kod isteğinde kod adımı temiz başlasın (eski hata mesajı kalmasın).
  const [istekSayisi, setIstekSayisi] = useState(0);
  const yeniIstek = () => {
    setEpostayiDuzenle(false);
    setIstekSayisi((n) => n + 1);
  };

  if (durum.adim === "kod" && !epostayiDuzenle) {
    return (
      <div className="flex flex-col gap-4">
        <KodAdimi key={istekSayisi} baslangic={durum} />

        <form action={gonder} onSubmit={yeniIstek}>
          <input type="hidden" name="email" value={durum.email} />
          <IkincilButon type="submit" disabled={gonderiliyor}>
            {gonderiliyor ? "Gönderiliyor…" : "Yeni kod gönder"}
          </IkincilButon>
        </form>
        <button
          type="button"
          onClick={() => setEpostayiDuzenle(true)}
          className="text-sm font-bold text-yazi-2 underline underline-offset-4"
        >
          Farklı e-posta kullan
        </button>
      </div>
    );
  }

  return (
    <form action={gonder} onSubmit={yeniIstek} className="flex flex-col gap-4">
      <div>
        <Etiket htmlFor="email">E-posta adresin</Etiket>
        <Girdi
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          placeholder="ornek@eposta.com"
          defaultValue={durum.email}
          required
        />
      </div>
      {!epostayiDuzenle && <HataMesaji>{durum.hata}</HataMesaji>}
      <AnaButon type="submit" disabled={gonderiliyor}>
        {gonderiliyor ? "Gönderiliyor…" : "Bana kod gönder"}
      </AnaButon>
      <p className="text-center text-sm text-yazi-2">
        Şifre yok: her girişte e-postana tek kullanımlık bir kod gelir.
      </p>
    </form>
  );
}

function KodAdimi({ baslangic }: { baslangic: GirisDurumu }) {
  const [durum, dogrula, dogrulaniyor] = useActionState(koduDogrula, baslangic);

  return (
    <form action={dogrula} className="flex flex-col gap-4">
      {durum.bilgi && (
        <p className="text-center text-sm font-semibold text-yazi-2">
          {durum.bilgi} Gelen kutunu (ve gereksiz klasörünü) kontrol et.
        </p>
      )}
      <div>
        <Etiket htmlFor="kod">E-postadaki kod</Etiket>
        <Girdi
          id="kod"
          name="kod"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9 ]*"
          maxLength={10}
          placeholder="123456"
          className="text-center text-2xl tracking-[0.4em]"
          autoFocus
          required
        />
      </div>
      <HataMesaji>{durum.hata}</HataMesaji>
      <AnaButon type="submit" disabled={dogrulaniyor}>
        {dogrulaniyor ? "Kontrol ediliyor…" : "Giriş yap"}
      </AnaButon>
    </form>
  );
}
