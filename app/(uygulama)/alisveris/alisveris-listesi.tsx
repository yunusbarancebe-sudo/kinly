"use client";

import { useActionState, useOptimistic, useRef, useState, useTransition } from "react";
import type { KilerOnerisi, ListeKalemi } from "@/lib/alisveris";
import { kategori, miktarMetni } from "@/lib/kiler-sabitler";
import { HataMesaji } from "@/components/ui";
import {
  alisverisiBitir,
  azalanlariEkle,
  isaretle,
  kalemSil,
  listeyeEkle,
  type EkleDurumu,
} from "./actions";

const BOS: EkleDurumu = {};

export function AlisverisListesi({
  kalemler,
  oneriler,
  azalanSayisi,
}: {
  kalemler: ListeKalemi[];
  oneriler: KilerOnerisi[];
  azalanSayisi: number;
}) {
  const [gorunen, iyimser] = useOptimistic(
    kalemler,
    (onceki, d: { id: string; tur: "isaret"; deger: boolean } | { id: string; tur: "sil" }) =>
      d.tur === "sil"
        ? onceki.filter((k) => k.id !== d.id)
        : onceki.map((k) => (k.id === d.id ? { ...k, checked: d.deger } : k)),
  );
  const [, start] = useTransition();
  const [mesaj, setMesaj] = useState<string | null>(null);
  const [isliyor, startIslem] = useTransition();

  const alinacak = gorunen.filter((k) => !k.checked);
  const sepette = gorunen.filter((k) => k.checked);

  // Alınacakları kategoriye göre grupla.
  const gruplar = new Map<string, ListeKalemi[]>();
  for (const k of alinacak) {
    const g = gruplar.get(k.category) ?? [];
    g.push(k);
    gruplar.set(k.category, g);
  }

  const toggle = (k: ListeKalemi) =>
    start(async () => {
      iyimser({ id: k.id, tur: "isaret", deger: !k.checked });
      await isaretle(k.id, !k.checked);
    });
  const sil = (k: ListeKalemi) =>
    start(async () => {
      iyimser({ id: k.id, tur: "sil" });
      await kalemSil(k.id);
    });

  return (
    <div className="flex flex-col gap-4">
      <EkleFormu oneriler={oneriler} />

      {azalanSayisi > 0 && (
        <button
          type="button"
          disabled={isliyor}
          onClick={() =>
            startIslem(async () => {
              const s = await azalanlariEkle();
              setMesaj(s.hata ?? `${s.eklenen} azalan ürün listeye eklendi.`);
            })
          }
          className="rounded-2xl border-2 border-dashed border-vurgu/60 px-4 py-3 text-left font-bold text-vurgu disabled:opacity-60"
        >
          📉 Kilerde {azalanSayisi} ürün azaldı, hepsini listeye ekle
        </button>
      )}

      {mesaj && <p className="rounded-2xl bg-kart px-4 py-3 text-sm font-bold">{mesaj}</p>}

      {gorunen.length === 0 && (
        <div className="rounded-3xl bg-kart p-6 text-center">
          <p className="text-4xl">🛒</p>
          <p className="mt-2 font-extrabold">Liste boş</p>
          <p className="mt-1 text-sm font-semibold text-yazi-2">
            Yukarıya yaz ya da kilerdeki bir ürünün sayfasından &quot;Listeye ekle&quot;ye dokun.
          </p>
        </div>
      )}

      {[...gruplar.entries()].map(([kod, liste]) => (
        <section key={kod}>
          <h2 className="mb-2 px-1 text-sm font-extrabold text-yazi-2">
            {kategori(kod).emoji} {kategori(kod).ad}
          </h2>
          <ul className="flex flex-col gap-2">
            {liste.map((k) => (
              <Satir key={k.id} kalem={k} onToggle={() => toggle(k)} onSil={() => sil(k)} />
            ))}
          </ul>
        </section>
      ))}

      {sepette.length > 0 && (
        <section className="mt-2">
          <h2 className="mb-2 px-1 text-sm font-extrabold text-yazi-2">🧺 Sepette ({sepette.length})</h2>
          <ul className="flex flex-col gap-2">
            {sepette.map((k) => (
              <Satir key={k.id} kalem={k} onToggle={() => toggle(k)} onSil={() => sil(k)} />
            ))}
          </ul>
          <button
            type="button"
            disabled={isliyor}
            onClick={() =>
              startIslem(async () => {
                const s = await alisverisiBitir();
                setMesaj(
                  s.hata ??
                    (s.kilere > 0
                      ? `Alışveriş tamam! ${s.kilere} ürün kilere stok olarak eklendi.`
                      : "Alışveriş tamam! Sepettekiler listeden kaldırıldı."),
                );
              })
            }
            className="mt-4 w-full rounded-2xl bg-vurgu px-5 py-4 font-extrabold text-zemin transition active:scale-[0.98] disabled:opacity-60"
          >
            {isliyor ? "İşleniyor…" : `✓ Alışverişi bitir (${sepette.length})`}
          </button>
          <p className="mt-2 text-center text-xs font-semibold text-yazi-2">
            Kilerde kayıtlı olanlar stoka eklenir, hepsi listeden kalkar.
          </p>
        </section>
      )}
    </div>
  );
}

function Satir({
  kalem,
  onToggle,
  onSil,
}: {
  kalem: ListeKalemi;
  onToggle: () => void;
  onSil: () => void;
}) {
  return (
    <li className="flex items-center gap-2 rounded-2xl bg-kart pr-2">
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={kalem.checked}
        className="flex min-w-0 flex-1 items-center gap-3 py-3.5 pl-4 text-left"
      >
        <span
          aria-hidden="true"
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 text-sm font-extrabold ${
            kalem.checked ? "border-vurgu bg-vurgu text-zemin" : "border-yazi-2/50"
          }`}
        >
          {kalem.checked ? "✓" : ""}
        </span>
        <span className={`min-w-0 flex-1 ${kalem.checked ? "text-yazi-2 line-through" : ""}`}>
          <span className="block truncate font-bold">{kalem.name}</span>
          {kalem.productId && !kalem.checked && (
            <span className="block text-xs font-semibold text-yazi-2">🫙 Kilerde kayıtlı</span>
          )}
        </span>
        {kalem.quantity !== null && (
          <span className="shrink-0 text-sm font-bold text-yazi-2">
            {kalem.unit ? miktarMetni(kalem.quantity, kalem.unit) : `×${kalem.quantity}`}
          </span>
        )}
      </button>
      <button
        type="button"
        onClick={onSil}
        aria-label={`${kalem.name} listeden sil`}
        className="h-9 w-9 shrink-0 rounded-xl text-lg font-bold text-yazi-2"
      >
        ×
      </button>
    </li>
  );
}

function EkleFormu({ oneriler }: { oneriler: KilerOnerisi[] }) {
  const [durum, gonder, bekliyor] = useActionState(listeyeEkle, BOS);
  const girdi = useRef<HTMLInputElement>(null);

  return (
    <form
      action={async (fd) => {
        gonder(fd);
        requestAnimationFrame(() => girdi.current?.focus());
      }}
      className="flex flex-col gap-2"
    >
      <div className="flex gap-2">
        <input
          ref={girdi}
          name="metin"
          list="kiler-onerileri"
          autoComplete="off"
          placeholder="Ne lazım? Örn. 2 kg elma"
          aria-label="Listeye eklenecek ürün"
          maxLength={120}
          required
          className="min-w-0 flex-1 rounded-2xl border-2 border-transparent bg-kart px-4 py-3.5 font-semibold text-yazi placeholder:text-yazi-2/60 outline-none focus:border-vurgu"
        />
        <button
          type="submit"
          disabled={bekliyor}
          className="shrink-0 rounded-2xl bg-vurgu px-5 text-xl font-extrabold text-zemin disabled:opacity-60"
          aria-label="Ekle"
        >
          +
        </button>
      </div>
      <datalist id="kiler-onerileri">
        {oneriler.map((o) => (
          <option key={o.id} value={o.name} />
        ))}
      </datalist>
      <HataMesaji>{durum.hata}</HataMesaji>
    </form>
  );
}
