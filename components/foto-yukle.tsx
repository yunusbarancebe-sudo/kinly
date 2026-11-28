"use client";

import { useRef, useState } from "react";
import { tarayiciIstemcisi } from "@/lib/supabase/client";

// Telefonda fotoğraf çeker/seçer, en fazla 640 px JPEG'e küçültür, Supabase Storage'a yükler.
// Yüklenen herkese açık adresi "gorsel" adlı gizli alana yazar (form kaydedilince ürüne bağlanır).
async function kucult(dosya: File, enFazla = 640): Promise<Blob> {
  const bmp = await createImageBitmap(dosya);
  const oran = Math.min(1, enFazla / Math.max(bmp.width, bmp.height));
  const tuval = document.createElement("canvas");
  tuval.width = Math.round(bmp.width * oran);
  tuval.height = Math.round(bmp.height * oran);
  tuval.getContext("2d")!.drawImage(bmp, 0, 0, tuval.width, tuval.height);
  bmp.close();
  return new Promise((coz, reddet) =>
    tuval.toBlob((b) => (b ? coz(b) : reddet(new Error("küçültülemedi"))), "image/jpeg", 0.8),
  );
}

export function FotoYukle({ familyId, mevcut }: { familyId: string; mevcut?: string | null }) {
  const girdi = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [durum, setDurum] = useState<string | null>(null);

  async function sec(e: React.ChangeEvent<HTMLInputElement>) {
    const dosya = e.target.files?.[0];
    if (!dosya) return;
    setDurum("Yükleniyor…");
    try {
      const blob = await kucult(dosya);
      const yol = `${familyId}/${crypto.randomUUID()}.jpg`;
      const supabase = tarayiciIstemcisi();
      const { error } = await supabase.storage
        .from("urun-gorselleri")
        .upload(yol, blob, { contentType: "image/jpeg", upsert: false });
      if (error) throw error;
      setUrl(supabase.storage.from("urun-gorselleri").getPublicUrl(yol).data.publicUrl);
      setDurum("Fotoğraf hazır ✓ Kaydet'e basınca ürüne eklenir.");
    } catch {
      setDurum("Fotoğraf yüklenemedi. Tekrar dene.");
    } finally {
      if (girdi.current) girdi.current.value = "";
    }
  }

  const gosterilen = url ?? mevcut ?? null;
  return (
    <div className="flex items-center gap-3">
      {gosterilen ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={gosterilen} alt="" className="h-16 w-16 shrink-0 rounded-2xl bg-white object-cover" />
      ) : (
        <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-zemin text-2xl">📷</span>
      )}
      <div className="min-w-0 flex-1">
        <button type="button" onClick={() => girdi.current?.click()} className="rounded-xl bg-zemin px-3 py-2 text-sm font-extrabold">
          {gosterilen ? "Fotoğrafı değiştir" : "📷 Fotoğraf çek / seç"}
        </button>
        {durum && <p className="mt-1 text-xs font-bold text-yazi-2">{durum}</p>}
      </div>
      <input ref={girdi} type="file" accept="image/*" capture="environment" onChange={sec} className="hidden" />
      {url && <input type="hidden" name="gorsel" value={url} />}
    </div>
  );
}
