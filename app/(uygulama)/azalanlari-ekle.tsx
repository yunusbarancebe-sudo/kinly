"use client";

import { useState, useTransition } from "react";
import { azalanlariEkle } from "./alisveris/actions";

export function AzalanlariEkleButonu() {
  const [bekliyor, start] = useTransition();
  const [mesaj, setMesaj] = useState<string | null>(null);

  if (mesaj) return <p className="mt-2 text-sm font-bold text-yazi-2">{mesaj}</p>;

  return (
    <button
      type="button"
      disabled={bekliyor}
      onClick={() =>
        start(async () => {
          const s = await azalanlariEkle();
          setMesaj(s.hata ?? (s.eklenen > 0 ? `✓ ${s.eklenen} ürün listeye eklendi` : "✓ Hepsi zaten listede"));
        })
      }
      className="mt-3 w-full rounded-2xl bg-zemin px-4 py-2.5 text-sm font-extrabold text-yazi disabled:opacity-60"
    >
      {bekliyor ? "Ekleniyor…" : "🛒 Hepsini alışveriş listesine ekle"}
    </button>
  );
}
