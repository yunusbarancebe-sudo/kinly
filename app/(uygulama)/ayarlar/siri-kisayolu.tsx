"use client";

import { useState, useTransition } from "react";
import { HataMesaji } from "@/components/ui";
import { kisayolAnahtariOlustur } from "./actions";

export function SiriKisayolu({ varMi }: { varMi: boolean }) {
  const [anahtar, setAnahtar] = useState<string | null>(null);
  const [hata, setHata] = useState<string | undefined>();
  const [bekliyor, start] = useTransition();
  const [kopyalandi, setKopyalandi] = useState<string | null>(null);
  const adres = typeof window !== "undefined" ? `${window.location.origin}/api/kisayol` : "/api/kisayol";

  const kopyala = async (metin: string, ad: string) => {
    try {
      await navigator.clipboard.writeText(metin);
      setKopyalandi(ad);
    } catch {
      setKopyalandi(null);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-semibold text-yazi-2">
        &quot;Hey Siri, listeye ekle&quot; de, söylediğin ürün ortak listeye düşsün. Bir kez kurman yeterli.
      </p>
      {!anahtar ? (
        <button
          type="button"
          disabled={bekliyor}
          onClick={() =>
            start(async () => {
              if (varMi && !confirm("Yeni anahtar oluşturulursa eski kısayol çalışmaz. Devam?")) return;
              const s = await kisayolAnahtariOlustur();
              setHata(s.hata);
              if (s.anahtar) setAnahtar(s.anahtar);
            })
          }
          className="rounded-2xl bg-zemin px-4 py-3 font-extrabold disabled:opacity-60"
        >
          {bekliyor ? "Oluşturuluyor…" : varMi ? "🔑 Yeni kısayol anahtarı oluştur" : "🔑 Kısayol anahtarı oluştur"}
        </button>
      ) : (
        <div className="flex flex-col gap-3 rounded-2xl bg-zemin p-4 text-sm">
          <p className="font-extrabold text-vurgu">Anahtarın (sadece şimdi görünür, kimseyle paylaşma):</p>
          <button type="button" onClick={() => kopyala(anahtar, "anahtar")} className="break-all rounded-xl bg-kart p-3 text-left font-mono text-xs">
            {anahtar}
          </button>
          <p className="text-xs font-bold text-yazi-2">{kopyalandi === "anahtar" ? "Anahtar kopyalandı ✓" : "Kopyalamak için dokun"}</p>
          <ol className="flex list-decimal flex-col gap-1.5 pl-5 font-semibold">
            <li>iPhone&apos;da <b>Kısayollar</b> uygulamasını aç, sağ üstte <b>+</b>&apos;ya bas.</li>
            <li><b>Eylem Ekle</b> → ara: <b>Metni Dikte Et</b> → ekle.</li>
            <li>Yine ara: <b>URL&apos;nin İçeriğini Al</b> → ekle. URL olarak şunu yaz:
              <button type="button" onClick={() => kopyala(adres, "adres")} className="mt-1 block break-all rounded-lg bg-kart px-2 py-1 font-mono text-xs">
                {adres}
              </button>
              {kopyalandi === "adres" && <span className="text-xs text-yazi-2">Adres kopyalandı ✓</span>}
            </li>
            <li>Bu eylemde <b>Yöntem: POST</b> seç. <b>Başlıklar</b>&apos;a ekle: anahtar <b>Authorization</b>, değer <b>Bearer </b> + anahtarın (Bearer&apos;dan sonra bir boşluk).</li>
            <li><b>İstek Gövdesi: JSON</b> → alan ekle: anahtar <b>metin</b>, değer olarak <b>Dikte Edilen Metin</b>&apos;i seç.</li>
            <li>Son olarak <b>Sonucu Göster</b> eylemini ekle.</li>
            <li>Kısayolun adını <b>Listeye ekle</b> yap. Artık &quot;Hey Siri, listeye ekle&quot; de, sonra &quot;süt ve ekmek&quot; gibi söyle.</li>
          </ol>
          <p className="text-xs font-semibold text-yazi-2">Android&apos;de: Google Asistan rutinleri veya &quot;HTTP Shortcuts&quot; uygulamasıyla aynı adrese aynı şekilde istek gönderebilirsin.</p>
        </div>
      )}
      <HataMesaji>{hata}</HataMesaji>
    </div>
  );
}
