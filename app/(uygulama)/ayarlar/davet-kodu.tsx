"use client";

import { useState, useTransition } from "react";
import { HataMesaji } from "@/components/ui";
import { davetKodunuYenile } from "./actions";

export function DavetKodu({ kod, kurucuMu }: { kod: string; kurucuMu: boolean }) {
  const [mesaj, setMesaj] = useState<string | null>(null);
  const [hata, setHata] = useState<string | undefined>();
  const [yenileniyor, startTransition] = useTransition();
  const gorunen = `${kod.slice(0, 4)}-${kod.slice(4)}`;

  async function paylas() {
    const metin = `kinly ailemize katıl! Uygulamayı aç, "Davetle katıl"a dokun ve bu kodu yaz: ${gorunen}\n${window.location.origin}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "kinly daveti", text: metin });
        return;
      }
      await navigator.clipboard.writeText(metin);
      setMesaj("Davet mesajı kopyalandı.");
    } catch {
      // Kullanıcı paylaşımı iptal etti; bir şey yapma.
    }
  }

  async function kopyala() {
    try {
      await navigator.clipboard.writeText(kod);
      setMesaj("Kod kopyalandı.");
    } catch {
      setMesaj("Kopyalanamadı; kodu elle yazabilirsin.");
    }
  }

  function yenile() {
    if (!confirm("Eski kod geçersiz olacak. Yeni kod oluşturulsun mu?")) return;
    startTransition(async () => {
      const sonuc = await davetKodunuYenile();
      setHata(sonuc.hata);
      if (!sonuc.hata) setMesaj("Yeni kod oluşturuldu.");
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        onClick={kopyala}
        className="rounded-2xl bg-zemin py-4 text-center font-mono text-3xl font-bold tracking-[0.25em] text-yazi"
        aria-label={`Davet kodu ${gorunen}, kopyalamak için dokun`}
      >
        {gorunen}
      </button>
      <button
        type="button"
        onClick={paylas}
        className="w-full rounded-2xl bg-vurgu px-5 py-3.5 font-extrabold text-zemin transition active:scale-[0.98]"
      >
        Davet kodunu paylaş
      </button>
      {kurucuMu && (
        <button
          type="button"
          onClick={yenile}
          disabled={yenileniyor}
          className="text-sm font-bold text-yazi-2 underline underline-offset-4 disabled:opacity-60"
        >
          {yenileniyor ? "Yenileniyor…" : "Kodu yenile"}
        </button>
      )}
      {mesaj && <p className="text-center text-sm font-bold text-yazi-2">{mesaj}</p>}
      <HataMesaji>{hata}</HataMesaji>
    </div>
  );
}
