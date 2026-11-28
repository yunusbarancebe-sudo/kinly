"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { tarayiciIstemcisi } from "@/lib/supabase/client";

// Bir tablodaki aile verisi değişince (ör. eşin listeye ürün ekleyince) sayfayı yeniler.
// Ayrıca uygulama arka plandan öne gelince de yeniler.
export function CanliYenile({ tablo, familyId }: { tablo: string; familyId: string }) {
  const router = useRouter();

  useEffect(() => {
    let zamanlayici: ReturnType<typeof setTimeout> | null = null;
    const yenile = () => {
      if (zamanlayici) clearTimeout(zamanlayici);
      zamanlayici = setTimeout(() => router.refresh(), 250);
    };

    const supabase = tarayiciIstemcisi();
    let kanal: ReturnType<typeof supabase.channel> | null = null;
    let iptal = false;

    (async () => {
      const { data } = await supabase.auth.getSession();
      if (iptal || !data.session) return;
      await supabase.realtime.setAuth(data.session.access_token);
      kanal = supabase
        .channel(`${tablo}:${familyId}`)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: tablo, filter: `family_id=eq.${familyId}` },
          yenile,
        )
        .on("postgres_changes", { event: "DELETE", schema: "public", table: tablo }, yenile)
        .subscribe();
    })();

    const gorunurluk = () => {
      if (document.visibilityState === "visible") yenile();
    };
    document.addEventListener("visibilitychange", gorunurluk);

    return () => {
      iptal = true;
      if (zamanlayici) clearTimeout(zamanlayici);
      document.removeEventListener("visibilitychange", gorunurluk);
      if (kanal) supabase.removeChannel(kanal);
    };
  }, [router, tablo, familyId]);

  return null;
}
