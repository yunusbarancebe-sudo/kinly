"use client";

import { useActionState, useState, useTransition } from "react";
import type { SabitDurum } from "@/lib/sabit";
import { cuzdanKategori, GELIR_KATEGORILERI, GIDER_KATEGORILERI, tl, type IslemTuru } from "@/lib/cuzdan-sabitler";
import { tarihKisa } from "@/lib/kiler-sabitler";
import { AnaButon, Etiket, Girdi, HataMesaji, Kart, Secim } from "@/components/ui";
import { odemeyiGeriAl, odendiIsaretle, sabitKaydet, sabitSil, type SabitFormDurumu } from "./actions";

const BOS: SabitFormDurumu = {};

export function SabitListesi({ kalemler }: { kalemler: SabitDurum[] }) {
  const [duzenlenen, setDuzenlenen] = useState<SabitDurum | "yeni" | null>(kalemler.length ? null : "yeni");
  const gelirler = kalemler.filter((k) => k.kind === "income");
  const giderler = kalemler.filter((k) => k.kind === "expense");

  return (
    <div className="flex flex-col gap-4">
      {duzenlenen ? (
        <SabitFormu
          key={duzenlenen === "yeni" ? "yeni" : duzenlenen.id}
          kalem={duzenlenen === "yeni" ? undefined : duzenlenen}
          kapat={() => setDuzenlenen(null)}
        />
      ) : (
        <button
          type="button"
          onClick={() => setDuzenlenen("yeni")}
          className="rounded-2xl bg-vurgu px-4 py-3.5 font-extrabold text-zemin"
        >
          + Sabit ödeme / gelir ekle
        </button>
      )}

      {giderler.length > 0 && <Grup baslik="Giderler" kalemler={giderler} duzenle={setDuzenlenen} />}
      {gelirler.length > 0 && <Grup baslik="Düzenli gelirler" kalemler={gelirler} duzenle={setDuzenlenen} />}
    </div>
  );
}

function Grup({
  baslik,
  kalemler,
  duzenle,
}: {
  baslik: string;
  kalemler: SabitDurum[];
  duzenle: (k: SabitDurum) => void;
}) {
  return (
    <section>
      <h2 className="mb-2 px-1 text-sm font-extrabold text-yazi-2">{baslik}</h2>
      <ul className="flex flex-col gap-2">
        {kalemler.map((k) => (
          <Satir key={k.id} k={k} duzenle={() => duzenle(k)} />
        ))}
      </ul>
    </section>
  );
}

function Satir({ k, duzenle }: { k: SabitDurum; duzenle: () => void }) {
  const [bekliyor, start] = useTransition();
  const gelir = k.kind === "income";
  const durumMetni = !k.active
    ? "Duraklatıldı"
    : k.odendi
      ? gelir ? "Alındı ✓" : "Ödendi ✓"
      : k.durum === "gecikti"
        ? `${-k.kalanGun} gün gecikti`
        : k.kalanGun === 0
          ? "Bugün"
          : `${tarihKisa(k.vade).slice(0, 5)} · ${k.kalanGun} gün`;

  return (
    <li className={`flex items-center gap-3 rounded-2xl bg-kart px-4 py-3 ${k.active ? "" : "opacity-50"}`}>
      <button type="button" onClick={duzenle} className="flex min-w-0 flex-1 items-center gap-3 text-left">
        <span className="text-2xl" aria-hidden="true">
          {cuzdanKategori(k.category).emoji}
        </span>
        <span className="min-w-0">
          <span className="block truncate font-bold">
            {k.name}
            {k.isSubscription && <span className="ml-1.5 text-xs text-yazi-2">abonelik</span>}
          </span>
          <span
            className={`block text-xs font-bold ${
              k.durum === "gecikti" && k.active ? "text-vurgu" : k.durum === "yaklasiyor" && k.active ? "text-vurgu/80" : "text-yazi-2"
            }`}
          >
            Her ayın {k.dayOfMonth}&apos;i · {durumMetni}
          </span>
        </span>
      </button>
      <span className="shrink-0 font-extrabold">{tl(k.amount, true)}</span>
      {k.active &&
        (k.odendi ? (
          <button
            type="button"
            disabled={bekliyor}
            onClick={() => start(() => odemeyiGeriAl(k.islemId!))}
            className="shrink-0 rounded-xl bg-zemin px-2.5 py-2 text-xs font-bold text-yazi-2 disabled:opacity-50"
            aria-label="Geri al"
          >
            ↩
          </button>
        ) : (
          <button
            type="button"
            disabled={bekliyor}
            onClick={() => start(() => odendiIsaretle(k.id))}
            className="shrink-0 rounded-xl bg-vurgu px-3 py-2 text-xs font-extrabold text-zemin disabled:opacity-50"
          >
            {gelir ? "Alındı" : "Ödendi"}
          </button>
        ))}
    </li>
  );
}

function SabitFormu({ kalem, kapat }: { kalem?: SabitDurum; kapat: () => void }) {
  const [tur, setTur] = useState<IslemTuru>(kalem?.kind ?? "expense");
  const [durum, gonder, bekliyor] = useActionState(async (o: SabitFormDurumu, fd: FormData) => {
    const s = await sabitKaydet(o, fd);
    if (s.tamam) kapat();
    return s;
  }, BOS);
  const [siliniyor, startSil] = useTransition();
  const kategoriler = tur === "income" ? GELIR_KATEGORILERI : GIDER_KATEGORILERI;

  return (
    <Kart>
      <form action={gonder} className="flex flex-col gap-3">
        {kalem && <input type="hidden" name="id" value={kalem.id} />}
        <input type="hidden" name="tur" value={tur} />
        <div className="grid grid-cols-2 gap-1 rounded-2xl bg-zemin p-1">
          {(
            [
              ["expense", "Gider"],
              ["income", "Gelir (maaş vb.)"],
            ] as [IslemTuru, string][]
          ).map(([kod, ad]) => (
            <button
              key={kod}
              type="button"
              onClick={() => setTur(kod)}
              aria-pressed={tur === kod}
              className={`rounded-xl py-2 text-sm font-extrabold ${tur === kod ? "bg-kart text-yazi" : "text-yazi-2"}`}
            >
              {ad}
            </button>
          ))}
        </div>
        <div>
          <Etiket htmlFor="s-ad">Adı</Etiket>
          <Girdi id="s-ad" name="ad" defaultValue={kalem?.name} maxLength={60} placeholder={tur === "income" ? "Maaş" : "Kira, elektrik, Netflix…"} required />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Etiket htmlFor="s-tutar">Tutar (₺)</Etiket>
            <Girdi id="s-tutar" name="tutar" inputMode="decimal" defaultValue={kalem ? String(kalem.amount).replace(".", ",") : ""} required />
          </div>
          <div>
            <Etiket htmlFor="s-gun">Ayın kaçında?</Etiket>
            <Girdi id="s-gun" name="gun" type="number" min={1} max={31} defaultValue={kalem?.dayOfMonth ?? ""} required />
          </div>
        </div>
        <div>
          <Etiket htmlFor="s-kat">Kategori</Etiket>
          <Secim id="s-kat" name="kategori" key={tur} defaultValue={kalem?.kind === tur ? kalem.category : kategoriler[0].kod}>
            {kategoriler.map((k) => (
              <option key={k.kod} value={k.kod}>
                {k.emoji} {k.ad}
              </option>
            ))}
          </Secim>
        </div>
        {tur === "expense" && (
          <label className="flex items-center gap-3 rounded-2xl bg-zemin px-4 py-3 font-bold">
            <input type="checkbox" name="abonelik" defaultChecked={kalem?.isSubscription} className="h-5 w-5 accent-[#F47C9C]" />
            📺 Abonelik (Netflix, Spotify, spor salonu…)
          </label>
        )}
        {kalem && (
          <label className="flex items-center gap-3 rounded-2xl bg-zemin px-4 py-3 font-bold">
            <input type="checkbox" name="aktif" value="on" defaultChecked={kalem.active} className="h-5 w-5 accent-[#F47C9C]" />
            Aktif (kapatırsan duraklatılır)
            <input type="hidden" name="aktif" value="off" />
          </label>
        )}
        <HataMesaji>{durum.hata}</HataMesaji>
        <div className="flex gap-2">
          <button type="button" onClick={kapat} className="rounded-2xl px-4 font-bold text-yazi-2">
            Vazgeç
          </button>
          <AnaButon type="submit" disabled={bekliyor}>
            {bekliyor ? "Kaydediliyor…" : "Kaydet"}
          </AnaButon>
        </div>
        {kalem && (
          <button
            type="button"
            disabled={siliniyor}
            onClick={() => {
              if (confirm(`"${kalem.name}" silinsin mi? Geçmiş ödemeler Cüzdan'da kalır.`)) {
                startSil(async () => {
                  await sabitSil(kalem.id);
                  kapat();
                });
              }
            }}
            className="py-2 text-sm font-bold text-vurgu"
          >
            Sil
          </button>
        )}
      </form>
    </Kart>
  );
}
