"use client";

import { useEffect, useRef, useState } from "react";

// Kamerayla barkod okuyucu (tam ekran).
// Tarayıcının kendi BarcodeDetector'ı varsa (Android Chrome) onu, yoksa (iPhone)
// ZXing WebAssembly sürümünü kullanır. WASM dosyası /zxing/ altından sunulur.

const FORMATLAR = ["ean_13", "ean_8", "upc_a", "upc_e", "code_128", "code_39", "itf"] as const;

type Algilayici = { detect: (kaynak: HTMLVideoElement) => Promise<{ rawValue: string }[]> };

async function algilayiciOlustur(): Promise<Algilayici> {
  const yerel = (globalThis as unknown as { BarcodeDetector?: { getSupportedFormats?: () => Promise<string[]>; new (o: { formats: string[] }): Algilayici } }).BarcodeDetector;
  if (yerel?.getSupportedFormats) {
    try {
      const destekli = await yerel.getSupportedFormats();
      if (destekli.includes("ean_13")) {
        return new yerel({ formats: FORMATLAR.filter((f) => destekli.includes(f)) });
      }
    } catch {
      // ZXing'e düş
    }
  }
  const { BarcodeDetector, prepareZXingModule } = await import("barcode-detector/ponyfill");
  prepareZXingModule({
    overrides: {
      locateFile: (yol: string, onEk: string) => (yol.endsWith(".wasm") ? `/zxing/${yol}` : onEk + yol),
    },
  });
  return new BarcodeDetector({ formats: [...FORMATLAR] }) as unknown as Algilayici;
}

export function BarkodOkuyucu({
  onOkundu,
  onKapat,
}: {
  onOkundu: (barkod: string) => void;
  onKapat: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [hata, setHata] = useState<string | null>(null);
  const [hazir, setHazir] = useState(false);
  const [elle, setElle] = useState("");
  const okunduRef = useRef(onOkundu);
  useEffect(() => {
    okunduRef.current = onOkundu;
  }, [onOkundu]);

  useEffect(() => {
    let akis: MediaStream | null = null;
    let zamanlayici: ReturnType<typeof setTimeout> | null = null;
    let bitti = false;

    async function basla() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setHata("Bu tarayıcı kamerayı desteklemiyor. Barkodu aşağıya elle yazabilirsin.");
        return;
      }
      try {
        const [algilayici, a] = await Promise.all([
          algilayiciOlustur(),
          navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
            audio: false,
          }),
        ]);
        akis = a;
        if (bitti) return;
        const video = videoRef.current!;
        video.srcObject = akis;
        await video.play();
        setHazir(true);

        const tara = async () => {
          if (bitti) return;
          try {
            if (video.readyState >= 2) {
              const sonuclar = await algilayici.detect(video);
              const deger = sonuclar.find((s) => s.rawValue)?.rawValue;
              if (deger && !bitti) {
                bitti = true;
                navigator.vibrate?.(80);
                okunduRef.current(deger);
                return;
              }
            }
          } catch {
            // tek karede hata olabilir; devam et
          }
          zamanlayici = setTimeout(tara, 200);
        };
        tara();
      } catch (e) {
        const ad = (e as { name?: string }).name;
        setHata(
          ad === "NotAllowedError"
            ? "Kamera izni verilmedi. Telefon ayarlarından bu uygulamaya/tarayıcıya kamera izni ver ya da barkodu elle yaz."
            : "Kamera açılamadı. Barkodu aşağıya elle yazabilirsin.",
        );
      }
    }

    basla();
    return () => {
      bitti = true;
      if (zamanlayici) clearTimeout(zamanlayici);
      akis?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black" role="dialog" aria-label="Barkod okuyucu">
      <div className="relative flex-1 overflow-hidden">
        <video ref={videoRef} playsInline muted autoPlay className="h-full w-full object-cover" />
        {hazir && !hata && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="h-40 w-[78%] max-w-sm rounded-3xl border-4 border-vurgu shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]" />
          </div>
        )}
        {!hazir && !hata && (
          <p className="absolute inset-0 flex items-center justify-center font-bold text-yazi">Kamera açılıyor…</p>
        )}
        <button
          type="button"
          onClick={onKapat}
          className="absolute right-4 top-[max(1rem,env(safe-area-inset-top))] rounded-full bg-black/60 px-4 py-2 font-extrabold text-white"
        >
          Kapat
        </button>
      </div>

      <div className="flex flex-col gap-3 bg-zemin px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <p className="text-center text-sm font-bold text-yazi-2">
          {hata ?? "Barkodu çerçevenin içine getir, otomatik okunur."}
        </p>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const temiz = elle.replace(/\D/g, "");
            if (temiz.length >= 4) onOkundu(temiz);
          }}
        >
          <input
            value={elle}
            onChange={(e) => setElle(e.target.value)}
            inputMode="numeric"
            placeholder="Barkod numarası"
            aria-label="Barkod numarasını elle yaz"
            className="min-w-0 flex-1 rounded-2xl bg-kart px-4 py-3 font-semibold text-yazi placeholder:text-yazi-2/60 outline-none"
          />
          <button type="submit" className="rounded-2xl bg-vurgu px-4 font-extrabold text-zemin">
            Ara
          </button>
        </form>
      </div>
    </div>
  );
}
