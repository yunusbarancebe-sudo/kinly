"use client";

import { useState, useTransition } from "react";
import type { TarifOnerisi } from "@/lib/tarifler";
import { eksikleriEkle } from "../../alisveris/actions";

export function TarifKartlari({ oneriler }: { oneriler: TarifOnerisi[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {oneriler.map((o) => (
        <TarifKarti key={o.tarif.ad} o={o} />
      ))}
    </ul>
  );
}

function TarifKarti({ o }: { o: TarifOnerisi }) {
  const [bekliyor, start] = useTransition();
  const [mesaj, setMesaj] = useState<string | null>(null);
  return (
    <li className="rounded-3xl bg-kart p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-lg font-extrabold">
          {o.tarif.emoji} {o.tarif.ad}
        </p>
        <span className="shrink-0 rounded-full bg-zemin px-3 py-1 text-xs font-bold text-yazi-2">{o.tarif.sure}</span>
      </div>
      {o.sktKullanir.length > 0 && (
        <p className="mt-1 text-sm font-bold text-vurgu">⏰ SKT&apos;si yaklaşanı değerlendir: {o.sktKullanir.join(", ")}</p>
      )}
      <p className="mt-2 text-sm font-semibold">
        <span className="text-yazi-2">Evde var: </span>
        {o.olan.join(", ")}
      </p>
      {o.eksik.length > 0 && (
        <p className="text-sm font-semibold">
          <span className="text-yazi-2">Eksik: </span>
          <span className="text-vurgu">{o.eksik.join(", ")}</span>
        </p>
      )}
      <details className="mt-2">
        <summary className="cursor-pointer text-sm font-bold text-yazi-2">Nasıl yapılır?</summary>
        <p className="mt-2 text-sm font-semibold leading-relaxed">{o.tarif.adimlar}</p>
      </details>
      {o.eksik.length > 0 &&
        (mesaj ? (
          <p className="mt-3 text-sm font-bold text-yazi-2">{mesaj}</p>
        ) : (
          <button
            type="button"
            disabled={bekliyor}
            onClick={() =>
              start(async () => {
                const n = await eksikleriEkle(o.eksik);
                setMesaj(n > 0 ? `✓ ${n} eksik malzeme listeye eklendi` : "✓ Eksikler zaten listede");
              })
            }
            className="mt-3 w-full rounded-2xl bg-zemin px-4 py-2.5 text-sm font-extrabold disabled:opacity-60"
          >
            🛒 Eksikleri alışveriş listesine ekle
          </button>
        ))}
    </li>
  );
}
