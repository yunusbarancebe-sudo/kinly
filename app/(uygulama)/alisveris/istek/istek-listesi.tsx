"use client";

import { useActionState, useState, useTransition } from "react";
import { tl } from "@/lib/cuzdan-sabitler";
import { AnaButon, Girdi, HataMesaji, Kart } from "@/components/ui";
import { istekAlindi, istekEkle, istekGuncelle, istekSil, type IstekDurumu } from "./actions";

export type IstekKalemi = {
  id: string;
  url: string | null;
  title: string;
  imageUrl: string | null;
  price: number | null;
  note: string | null;
  bought: boolean;
};

const BOS: IstekDurumu = {};

export function IstekListesi({ kalemler }: { kalemler: IstekKalemi[] }) {
  const [durum, gonder, bekliyor] = useActionState(istekEkle, BOS);
  const toplam = kalemler.filter((k) => !k.bought && k.price).reduce((s, k) => s + (k.price ?? 0), 0);

  return (
    <div className="flex flex-col gap-4">
      <Kart>
        <form action={gonder} className="flex flex-col gap-3">
          <Girdi name="link" inputMode="url" placeholder="Ürün linkini yapıştır (Trendyol, Hepsiburada…)" aria-label="Ürün linki" />
          <details>
            <summary className="cursor-pointer text-sm font-bold text-yazi-2">Link yok / elle yaz</summary>
            <div className="mt-3 grid grid-cols-[1fr_8rem] gap-2">
              <Girdi name="baslik" maxLength={160} placeholder="Ne istiyorsun?" aria-label="Başlık" />
              <Girdi name="fiyat" inputMode="decimal" placeholder="Fiyat ₺" aria-label="Fiyat" />
            </div>
          </details>
          <HataMesaji>{durum.hata}</HataMesaji>
          {durum.bilgi && <p className="text-sm font-bold text-yazi-2">{durum.bilgi}</p>}
          <AnaButon type="submit" disabled={bekliyor}>
            {bekliyor ? "Link okunuyor…" : "İstek listesine ekle"}
          </AnaButon>
        </form>
      </Kart>

      {toplam > 0 && (
        <p className="px-1 text-sm font-bold text-yazi-2">
          Alınacakların toplamı: <span className="text-yazi">{tl(toplam, true)}</span>
        </p>
      )}

      {kalemler.length === 0 ? (
        <div className="rounded-3xl bg-kart p-6 text-center">
          <p className="text-4xl">🎁</p>
          <p className="mt-2 font-extrabold">İstek listesi boş</p>
          <p className="mt-1 text-sm font-semibold text-yazi-2">Telefonda bir üründe &quot;Paylaş → Kopyala&quot; deyip linki buraya yapıştır.</p>
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {kalemler.map((k) => (
            <Satir key={k.id} k={k} />
          ))}
        </ul>
      )}
    </div>
  );
}

function Satir({ k }: { k: IstekKalemi }) {
  const [bekliyor, start] = useTransition();
  const [duzenle, setDuzenle] = useState(false);
  const [hata, setHata] = useState<string | null>(null);

  if (duzenle) {
    return (
      <li className="rounded-2xl bg-kart p-3">
        <form
          action={(fd) =>
            start(async () => {
              const h = await istekGuncelle(k.id, String(fd.get("baslik") ?? ""), String(fd.get("fiyat") ?? ""));
              setHata(h);
              if (!h) setDuzenle(false);
            })
          }
          className="flex flex-col gap-2"
        >
          <Girdi name="baslik" defaultValue={k.title} maxLength={160} aria-label="Ad" required />
          <div className="flex gap-2">
            <Girdi name="fiyat" inputMode="decimal" defaultValue={k.price ? String(k.price).replace(".", ",") : ""} placeholder="Fiyat ₺" aria-label="Fiyat" />
            <button type="button" onClick={() => setDuzenle(false)} className="shrink-0 rounded-2xl px-3 font-bold text-yazi-2">
              Vazgeç
            </button>
            <button type="submit" disabled={bekliyor} className="shrink-0 rounded-2xl bg-vurgu px-4 font-extrabold text-zemin disabled:opacity-60">
              Kaydet
            </button>
          </div>
          <HataMesaji>{hata}</HataMesaji>
        </form>
      </li>
    );
  }

  return (
    <li className={`flex items-center gap-3 rounded-2xl bg-kart p-3 ${k.bought ? "opacity-50" : ""}`}>
      {k.imageUrl ? (
        // Dış site görseli; next/image yerine düz img.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={k.imageUrl} alt="" referrerPolicy="no-referrer" loading="lazy" className="h-16 w-16 shrink-0 rounded-xl bg-white object-contain" />
      ) : (
        <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-zemin text-2xl">🎁</span>
      )}
      <div className="min-w-0 flex-1">
        {k.url ? (
          <a href={k.url} target="_blank" rel="noopener noreferrer" className={`line-clamp-2 font-bold underline-offset-4 hover:underline ${k.bought ? "line-through" : ""}`}>
            {k.title}
          </a>
        ) : (
          <p className={`line-clamp-2 font-bold ${k.bought ? "line-through" : ""}`}>{k.title}</p>
        )}
        <p className="text-sm font-extrabold text-vurgu">
          {k.price ? tl(k.price) : ""}
          <button type="button" onClick={() => setDuzenle(true)} className="ml-2 text-xs font-bold text-yazi-2 underline underline-offset-2">
            Düzenle
          </button>
        </p>
      </div>
      <div className="flex shrink-0 flex-col gap-1.5">
        <button
          type="button"
          disabled={bekliyor}
          onClick={() => start(() => istekAlindi(k.id, !k.bought))}
          className="rounded-xl bg-zemin px-3 py-1.5 text-xs font-extrabold disabled:opacity-50"
        >
          {k.bought ? "↩" : "Alındı"}
        </button>
        <button
          type="button"
          disabled={bekliyor}
          onClick={() => confirm("Silinsin mi?") && start(() => istekSil(k.id))}
          className="rounded-xl px-3 py-1.5 text-xs font-bold text-yazi-2 disabled:opacity-50"
          aria-label="Sil"
        >
          Sil
        </button>
      </div>
    </li>
  );
}
