"use client";

import { useState } from "react";
import type { Hedef } from "@/lib/finans";
import { tl } from "@/lib/cuzdan-sabitler";
import { tarihKisa } from "@/lib/kiler-sabitler";
import { Etiket, Girdi, Kart } from "@/components/ui";
import { IlerlemeCubugu } from "@/components/ilerleme-cubugu";
import { EylemFormu } from "@/components/eylem-formu";
import { hedefKaydet, katkiEkle, kayitSil } from "../finans-actions";

const EMOJILER = ["🎯", "🏖️", "🚗", "🏠", "🎓", "💍", "👶", "🛟", "📱", "✈️"];

export function HedefListesi({ hedefler }: { hedefler: Hedef[] }) {
  const [acik, setAcik] = useState<string | null>(hedefler.length ? null : "yeni");

  return (
    <div className="flex flex-col gap-4">
      {acik === "yeni" ? (
        <Kart>
          <HedefFormu kapat={() => setAcik(null)} />
        </Kart>
      ) : (
        <button type="button" onClick={() => setAcik("yeni")} className="rounded-2xl bg-vurgu px-4 py-3.5 font-extrabold text-zemin">
          + Yeni hedef
        </button>
      )}

      {hedefler.map((h) => {
        const oran = h.saved / h.target;
        return (
          <Kart key={h.id}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-lg font-extrabold">
                  {h.emoji} {h.name}
                </p>
                <p className="text-sm font-semibold text-yazi-2">
                  {tl(h.saved, true)} / {tl(h.target, true)}
                  {h.targetDate && ` · ${tarihKisa(h.targetDate)}`}
                </p>
              </div>
              <p className="text-xl font-extrabold text-vurgu">%{Math.min(100, Math.round(oran * 100))}</p>
            </div>
            <div className="mt-3">
              <IlerlemeCubugu oran={oran} limitli={false} />
            </div>
            {oran >= 1 ? (
              <p className="mt-2 text-sm font-bold text-vurgu">🎉 Hedefe ulaştınız!</p>
            ) : (
              h.aylikGereken && (
                <p className="mt-2 text-sm font-semibold text-yazi-2">
                  Tarihe yetişmek için ayda ~{tl(h.aylikGereken, true)} biriktirmelisiniz.
                </p>
              )
            )}

            {acik === h.id ? (
              <div className="mt-4 flex flex-col gap-4">
                <EylemFormu eylem={katkiEkle} dugme="Kaydet" onKapat={() => setAcik(null)}>
                  <input type="hidden" name="hedefId" value={h.id} />
                  <div className="grid grid-cols-2 gap-1 rounded-2xl bg-zemin p-1 text-sm font-extrabold">
                    <label className="rounded-xl py-2 text-center has-[:checked]:bg-kart">
                      <input type="radio" name="yon" value="ekle" defaultChecked className="sr-only" />+ Para ekle
                    </label>
                    <label className="rounded-xl py-2 text-center has-[:checked]:bg-kart">
                      <input type="radio" name="yon" value="cek" className="sr-only" />− Para çek
                    </label>
                  </div>
                  <Girdi name="tutar" inputMode="decimal" placeholder="Tutar (₺)" aria-label="Tutar" required />
                </EylemFormu>
                <details>
                  <summary className="cursor-pointer text-sm font-bold text-yazi-2">Hedefi düzenle</summary>
                  <div className="mt-3">
                    <HedefFormu hedef={h} kapat={() => setAcik(null)} />
                  </div>
                </details>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAcik(h.id)}
                className="mt-4 w-full rounded-2xl bg-zemin px-4 py-2.5 text-sm font-extrabold"
              >
                Para ekle / düzenle
              </button>
            )}
          </Kart>
        );
      })}
    </div>
  );
}

function HedefFormu({ hedef, kapat }: { hedef?: Hedef; kapat: () => void }) {
  const [emoji, setEmoji] = useState(hedef?.emoji ?? "🎯");
  return (
    <EylemFormu
      eylem={hedefKaydet}
      onKapat={kapat}
      silEylemi={hedef ? () => kayitSil("savings_goals", hedef.id) : undefined}
      silOnay="Hedef ve tüm birikim kayıtları silinsin mi?"
    >
      {hedef && <input type="hidden" name="id" value={hedef.id} />}
      <input type="hidden" name="emoji" value={emoji} />
      <div className="flex flex-wrap gap-1.5">
        {EMOJILER.map((e) => (
          <button
            key={e}
            type="button"
            onClick={() => setEmoji(e)}
            aria-pressed={emoji === e}
            className={`h-10 w-10 rounded-xl text-xl ${emoji === e ? "bg-vurgu" : "bg-zemin"}`}
          >
            {e}
          </button>
        ))}
      </div>
      <div>
        <Etiket htmlFor="h-ad">Hedef adı</Etiket>
        <Girdi id="h-ad" name="ad" defaultValue={hedef?.name} maxLength={60} placeholder="Yaz tatili" required />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Etiket htmlFor="h-tutar">Hedef (₺)</Etiket>
          <Girdi id="h-tutar" name="hedef" inputMode="decimal" defaultValue={hedef ? String(hedef.target) : ""} required />
        </div>
        <div>
          <Etiket htmlFor="h-tarih">Tarih (isteğe bağlı)</Etiket>
          <Girdi id="h-tarih" name="tarih" type="date" defaultValue={hedef?.targetDate ?? ""} className="px-3" />
        </div>
      </div>
    </EylemFormu>
  );
}
