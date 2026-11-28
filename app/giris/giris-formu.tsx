"use client";

import { useActionState, useState } from "react";
import { AnaButon, Etiket, Girdi, HataMesaji } from "@/components/ui";
import { girisYap, type GirisDurumu } from "./actions";

const BASLANGIC: GirisDurumu = {};

export function GirisFormu() {
  const [mod, setMod] = useState<"giris" | "kayit">("giris");
  const [durum, gonder, bekliyor] = useActionState(girisYap, BASLANGIC);
  const [sifreGoster, setSifreGoster] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-zemin p-1">
        <ModButonu aktif={mod === "giris"} onClick={() => setMod("giris")}>
          Giriş yap
        </ModButonu>
        <ModButonu aktif={mod === "kayit"} onClick={() => setMod("kayit")}>
          Hesap oluştur
        </ModButonu>
      </div>

      <form action={gonder} className="flex flex-col gap-4">
        <input type="hidden" name="mod" value={mod} />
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
        <div>
          <Etiket htmlFor="sifre">{mod === "kayit" ? "Yeni şifre (en az 8 karakter)" : "Şifre"}</Etiket>
          <div className="relative">
            <Girdi
              id="sifre"
              name="sifre"
              type={sifreGoster ? "text" : "password"}
              autoComplete={mod === "kayit" ? "new-password" : "current-password"}
              minLength={8}
              className="pr-20"
              required
            />
            <button
              type="button"
              onClick={() => setSifreGoster((g) => !g)}
              className="absolute inset-y-0 right-3 my-auto h-8 rounded-lg px-2 text-sm font-bold text-yazi-2"
            >
              {sifreGoster ? "Gizle" : "Göster"}
            </button>
          </div>
        </div>
        <HataMesaji>{durum.hata}</HataMesaji>
        <AnaButon type="submit" disabled={bekliyor}>
          {bekliyor ? "Bekle…" : mod === "kayit" ? "Hesabı oluştur" : "Giriş yap"}
        </AnaButon>
      </form>

      {mod === "kayit" && (
        <p className="text-center text-sm text-yazi-2">
          Telefonun şifreyi kaydetmeyi önerirse kabul et; sonraki girişler tek dokunuşla olur.
        </p>
      )}
    </div>
  );
}

function ModButonu({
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
        aktif ? "bg-kart text-yazi" : "text-yazi-2"
      }`}
    >
      {children}
    </button>
  );
}
