"use client";

import { useState, useTransition } from "react";
import type { BekleyenHarcama } from "@/lib/bekleyen";
import { GIDER_KATEGORILERI, gunBasligi, tl } from "@/lib/cuzdan-sabitler";
import { HataMesaji, Secim } from "@/components/ui";
import { bekleyenOnayla, bekleyenSil } from "./bekleyen-actions";

export function BekleyenHarcamalar({ liste }: { liste: BekleyenHarcama[] }) {
  if (liste.length === 0) return null;
  const toplam = liste.reduce((s, b) => s + b.tutar, 0);
  return (
    <section className="rounded-3xl border-2 border-vurgu/60 bg-kart p-4">
      <div className="mb-3 flex items-center justify-between gap-2 px-1">
        <p className="font-extrabold">🧾 Bekleyen harcamalar ({liste.length})</p>
        <p className="text-sm font-bold text-yazi-2">{tl(toplam, true)}</p>
      </div>
      <ul className="flex flex-col gap-3">
        {liste.map((b) => (
          <Satir key={b.id} b={b} />
        ))}
      </ul>
    </section>
  );
}

function Satir({ b }: { b: BekleyenHarcama }) {
  const [kategori, setKategori] = useState(b.kategori ?? "");
  const [not, setNot] = useState(b.yer);
  const [hata, setHata] = useState<string>();
  const [bekliyor, start] = useTransition();

  return (
    <li className={`rounded-2xl bg-zemin p-3 ${bekliyor ? "opacity-60" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <input
          value={not}
          onChange={(e) => setNot(e.target.value)}
          maxLength={200}
          aria-label="Açıklama"
          placeholder="Açıklama"
          className="min-w-0 flex-1 rounded-lg bg-transparent font-bold text-yazi outline-none focus:bg-kart focus:px-2"
        />
        <span className="shrink-0 font-extrabold text-vurgu">−{tl(b.tutar)}</span>
      </div>
      <p className="mt-0.5 text-xs font-semibold text-yazi-2">
        {gunBasligi(b.tarih)}
        {b.kaynak === "siri" ? " · Siri" : " · banka bildirimi"}
      </p>
      <div className="mt-2 flex gap-2">
        <Secim
          value={kategori}
          onChange={(e) => setKategori(e.target.value)}
          aria-label="Kategori"
          className="min-w-0 flex-1 py-2.5 text-sm"
        >
          <option value="" disabled>
            Kategori seç…
          </option>
          {GIDER_KATEGORILERI.map((k) => (
            <option key={k.kod} value={k.kod}>
              {k.emoji} {k.ad}
            </option>
          ))}
        </Secim>
        <button
          type="button"
          disabled={bekliyor || !kategori}
          onClick={() =>
            start(async () => {
              const s = await bekleyenOnayla(b.id, kategori, not, { tutar: b.tutar, yer: b.yer, tarih: b.tarih });
              setHata(s.hata);
            })
          }
          className="shrink-0 rounded-2xl bg-vurgu px-4 font-extrabold text-zemin disabled:opacity-50"
        >
          Ekle
        </button>
        <button
          type="button"
          disabled={bekliyor}
          aria-label="Sil"
          onClick={() => confirm("Bu bekleyen harcama silinsin mi?") && start(() => bekleyenSil(b.id))}
          className="shrink-0 rounded-2xl border-2 border-yazi-2/30 px-3 font-extrabold disabled:opacity-50"
        >
          🗑️
        </button>
      </div>
      {hata && (
        <div className="mt-2">
          <HataMesaji>{hata}</HataMesaji>
        </div>
      )}
    </li>
  );
}
