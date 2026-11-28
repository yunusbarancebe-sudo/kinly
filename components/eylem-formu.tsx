"use client";

import { useActionState, useTransition, type ReactNode } from "react";
import { AnaButon, HataMesaji } from "@/components/ui";

type Durum = { hata?: string; tamam?: boolean };

// Ortak form kabı: sunucu işlemini çalıştırır, hata gösterir, başarıda onKapat'ı çağırır.
export function EylemFormu({
  eylem,
  children,
  dugme = "Kaydet",
  onKapat,
  silEylemi,
  silOnay,
}: {
  eylem: (o: Durum, fd: FormData) => Promise<Durum>;
  children: ReactNode;
  dugme?: string;
  onKapat?: () => void;
  silEylemi?: () => Promise<void>;
  silOnay?: string;
}) {
  const [durum, gonder, bekliyor] = useActionState(async (o: Durum, fd: FormData) => {
    const s = await eylem(o, fd);
    if (s.tamam) onKapat?.();
    return s;
  }, {});
  const [siliniyor, startSil] = useTransition();

  return (
    <form action={gonder} className="flex flex-col gap-3">
      {children}
      <HataMesaji>{durum.hata}</HataMesaji>
      <div className="flex gap-2">
        {onKapat && (
          <button type="button" onClick={onKapat} className="rounded-2xl px-4 font-bold text-yazi-2">
            Vazgeç
          </button>
        )}
        <AnaButon type="submit" disabled={bekliyor}>
          {bekliyor ? "Kaydediliyor…" : dugme}
        </AnaButon>
      </div>
      {silEylemi && (
        <button
          type="button"
          disabled={siliniyor}
          onClick={() => {
            if (confirm(silOnay ?? "Silinsin mi? Geri alınamaz.")) {
              startSil(async () => {
                await silEylemi();
                onKapat?.();
              });
            }
          }}
          className="py-2 text-sm font-bold text-vurgu disabled:opacity-50"
        >
          {siliniyor ? "Siliniyor…" : "Sil"}
        </button>
      )}
    </form>
  );
}
