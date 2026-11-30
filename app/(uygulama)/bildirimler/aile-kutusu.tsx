"use client";

import Link from "next/link";
import { useActionState, useEffect, useTransition } from "react";
import type { KutuOlayi } from "@/lib/aile-kutusu";
import { HataMesaji } from "@/components/ui";
import { mesajGonder, okunduIsaretle, olaySil, type MesajDurumu } from "./actions";

const BOS: MesajDurumu = {};

const saat = new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" });
const gun = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", weekday: "long", timeZone: "Europe/Istanbul" });
const gunAnahtari = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" });

export function AileKutusu({ olaylar }: { olaylar: KutuOlayi[] }) {
  const [durum, gonder, bekliyor] = useActionState(mesajGonder, BOS);

  // Sayfa açıldığında ve yeni olay geldiğinde "okundu" say.
  useEffect(() => {
    okunduIsaretle();
  }, [olaylar.length]);

  const gruplar = new Map<string, KutuOlayi[]>();
  for (const o of olaylar) {
    const g = gunAnahtari.format(new Date(o.createdAt));
    gruplar.set(g, [...(gruplar.get(g) ?? []), o]);
  }

  return (
    <div className="flex flex-col gap-4">
      <form action={gonder} className="flex flex-col gap-2">
        <div className="flex gap-2">
          <textarea
            name="mesaj"
            rows={2}
            maxLength={500}
            placeholder="Ailene mesaj yaz… (ör. Akşam ekmek alır mısın?)"
            aria-label="Mesaj"
            required
            className="min-w-0 flex-1 resize-none rounded-2xl border-2 border-transparent bg-kart px-4 py-3 font-semibold text-yazi placeholder:text-yazi-2/60 outline-none focus:border-vurgu"
          />
          <button
            type="submit"
            disabled={bekliyor}
            className="shrink-0 rounded-2xl bg-vurgu px-4 font-extrabold text-zemin disabled:opacity-60"
          >
            {bekliyor ? "…" : "Gönder"}
          </button>
        </div>
        <HataMesaji>{durum.hata}</HataMesaji>
      </form>

      {olaylar.length === 0 ? (
        <div className="rounded-3xl bg-kart p-6 text-center">
          <p className="text-4xl">📬</p>
          <p className="mt-2 font-extrabold">Henüz bir şey yok</p>
          <p className="mt-1 text-sm font-semibold text-yazi-2">
            Gelir, harcama, ödeme ve alışveriş olayları burada görünür; eşinin telefonuna da bildirim gider.
          </p>
        </div>
      ) : (
        [...gruplar.entries()].map(([anahtar, liste]) => (
          <section key={anahtar}>
            <h2 className="mb-2 px-1 text-sm font-extrabold text-yazi-2">{gun.format(new Date(liste[0].createdAt))}</h2>
            <ul className="flex flex-col gap-2">
              {liste.map((o) => (
                <Olay key={o.id} o={o} />
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}

function Olay({ o }: { o: KutuOlayi }) {
  const [bekliyor, start] = useTransition();
  const mesaj = o.kind === "mesaj";
  const icerik = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="font-extrabold">{o.title}</p>
        <span className="shrink-0 text-xs font-bold text-yazi-2">{saat.format(new Date(o.createdAt))}</span>
      </div>
      {o.body && <p className={`mt-0.5 font-semibold ${mesaj ? "whitespace-pre-wrap text-yazi" : "text-sm text-yazi-2"}`}>{o.body}</p>}
    </>
  );

  return (
    <li
      className={`relative rounded-2xl px-4 py-3 ${mesaj ? (o.benim ? "ml-8 bg-kart" : "mr-8 bg-kart") : "bg-kart/60"} ${
        o.yeni ? "ring-2 ring-vurgu" : ""
      }`}
    >
      {o.url && !mesaj ? (
        <Link href={o.url} className="block">
          {icerik}
        </Link>
      ) : (
        icerik
      )}
      {o.benim && mesaj && (
        <button
          type="button"
          disabled={bekliyor}
          onClick={() => confirm("Mesaj silinsin mi?") && start(() => olaySil(o.id))}
          className="mt-1 text-xs font-bold text-yazi-2 underline underline-offset-2 disabled:opacity-50"
        >
          Sil
        </button>
      )}
    </li>
  );
}
