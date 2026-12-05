"use client";

import { useState, useTransition, type ReactNode } from "react";
import { HataMesaji } from "@/components/ui";
import { kisayolAnahtariOlustur } from "./actions";

type Bolum = "harcama" | "siri-harcama" | "liste";

export function SiriKisayolu({ varMi }: { varMi: boolean }) {
  const [anahtar, setAnahtar] = useState<string | null>(null);
  const [hata, setHata] = useState<string | undefined>();
  const [bekliyor, start] = useTransition();
  const [kopyalandi, setKopyalandi] = useState<string | null>(null);
  const [acik, setAcik] = useState<Bolum>("harcama");
  const koken = typeof window !== "undefined" ? window.location.origin : "";
  const listeAdresi = `${koken}/api/kisayol`;
  const harcamaAdresi = `${koken}/api/kisayol/harcama`;

  const kopyala = async (metin: string, ad: string) => {
    try {
      await navigator.clipboard.writeText(metin);
      setKopyalandi(ad);
    } catch {
      setKopyalandi(null);
    }
  };

  const kopya = ({ metin, ad }: { metin: string; ad: string }) => (
    <>
      <button
        type="button"
        onClick={() => kopyala(metin, ad)}
        className="mt-1 block break-all rounded-lg bg-kart px-2 py-1 text-left font-mono text-xs"
      >
        {metin}
      </button>
      {kopyalandi === ad && <span className="text-xs text-yazi-2">Kopyalandı ✓</span>}
    </>
  );

  const urlAdimi = ({ adres, ad, govde }: { adres: string; ad: string; govde: ReactNode }) => (
    <>
      <li>
        Ara: <b>URL&apos;nin İçeriğini Al</b> → ekle. URL olarak şunu yapıştır:
        {kopya({ metin: adres, ad })}
      </li>
      <li>
        Eylemdeki oka dokun: <b>Yöntem: POST</b>. <b>Başlıklar</b> → yeni başlık: anahtar <b>Authorization</b>, değer{" "}
        <b>Bearer </b> + anahtarın (Bearer&apos;dan sonra bir boşluk).
      </li>
      <li>
        <b>İstek Gövdesi: JSON</b> → {govde}
      </li>
    </>
  );

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-semibold text-yazi-2">
        Banka bildirimini tek dokunuşla Cüzdan&apos;a at, Siri ile harcama ya da alışveriş listesine ürün ekle. Önce bir
        kez anahtar oluştur; üç kısayol da aynı anahtarı kullanır.
      </p>
      {!anahtar ? (
        <button
          type="button"
          disabled={bekliyor}
          onClick={() =>
            start(async () => {
              if (varMi && !confirm("Yeni anahtar oluşturulursa eski kısayollar çalışmaz (anahtarı onlarda da değiştirmen gerekir). Devam?")) return;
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
          <p className="text-xs font-bold text-yazi-2">
            {kopyalandi === "anahtar" ? "Anahtar kopyalandı ✓" : "Kopyalamak için dokun. Kurulum bitene kadar bu sayfayı kapatma."}
          </p>

          <div className="flex gap-1.5 overflow-x-auto">
            {(
              [
                ["harcama", "🧾 Banka bildirimi"],
                ["siri-harcama", "🎙️ Siri: harcama"],
                ["liste", "🛒 Siri: liste"],
              ] as [Bolum, string][]
            ).map(([k, ad]) => (
              <button
                key={k}
                type="button"
                onClick={() => setAcik(k)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-extrabold ${acik === k ? "bg-vurgu text-zemin" : "bg-kart"}`}
              >
                {ad}
              </button>
            ))}
          </div>

          {acik === "harcama" && (
            <>
              <p className="font-semibold text-yazi-2">
                Enpara bildirimi ekrandayken telefonun arkasına iki kez dokun; tutar ve yer Cüzdan&apos;da onay bekleyenlere düşer.
                Ekran görüntüsü sadece telefonda okunur, hiçbir yere gönderilmez ve fotoğraflara kaydedilmez.
              </p>
              <ol className="flex list-decimal flex-col gap-1.5 pl-5 font-semibold">
                <li>iPhone&apos;da <b>Kısayollar</b> uygulamasını aç, sağ üstte <b>+</b>&apos;ya bas.</li>
                <li><b>Eylem Ekle</b> → ara: <b>Ekran Görüntüsü Al</b> → ekle.</li>
                <li>Ara: <b>Görüntüden Metni Ayıkla</b> → ekle (girdi olarak <b>Ekran Görüntüsü</b> seçili olmalı).</li>
                {urlAdimi({ adres: harcamaAdresi, ad: "harcama", govde: (<>alan ekle: anahtar <b>metin</b>, değer olarak <b>Görüntüden Ayıklanan Metin</b>&apos;i seç.</>) })}
                <li>Ara: <b>Bildirim Göster</b> → ekle, içine <b>URL İçeriği</b>&apos;ni koy.</li>
                <li>Kısayolun adını <b>Harcamayı kinly&apos;ye at</b> yap, kaydet.</li>
                <li>
                  iPhone <b>Ayarlar</b> → <b>Erişilebilirlik</b> → <b>Dokunma</b> → en altta <b>Arkaya Dokunma</b> → <b>Çift
                  Dokunma</b> → listeden <b>Harcamayı kinly&apos;ye at</b>&apos;ı seç.
                </li>
              </ol>
              <p className="rounded-xl bg-kart p-3 text-xs font-semibold">
                💡 Kilit ekranında bildirim kısaltılmış görünüyorsa önce bildirime basılı tutup açarak tamamını göster, sonra
                arkaya iki kez dokun. Enpara uygulamasındaki bildirim listesinde de çalışır; ekranda birden çok harcama varsa
                hepsini alır, aynısını iki kez eklemez.
              </p>
            </>
          )}

          {acik === "siri-harcama" && (
            <>
              <p className="font-semibold text-yazi-2">
                &quot;Hey Siri, kinly harcama&quot; de, sonra &quot;250 Migros&quot; gibi söyle. Onay bekleyenlere düşer.
              </p>
              <ol className="flex list-decimal flex-col gap-1.5 pl-5 font-semibold">
                <li><b>Kısayollar</b> → <b>+</b> → <b>Eylem Ekle</b> → ara: <b>Metni Dikte Et</b> → ekle.</li>
                {urlAdimi({ adres: harcamaAdresi, ad: "siri-harcama", govde: (<>
                      iki alan ekle: anahtar <b>metin</b> değer <b>Dikte Edilen Metin</b>; anahtar <b>kaynak</b> değer{" "}
                      <b>siri</b> (elle yaz).
                    </>) })}
                <li>Ara: <b>Sonucu Göster</b> → ekle.</li>
                <li>Kısayolun adını <b>kinly harcama</b> yap.</li>
              </ol>
            </>
          )}

          {acik === "liste" && (
            <>
              <p className="font-semibold text-yazi-2">
                &quot;Hey Siri, listeye ekle&quot; de, söylediğin ürün ortak alışveriş listesine düşsün.
              </p>
              <ol className="flex list-decimal flex-col gap-1.5 pl-5 font-semibold">
                <li><b>Kısayollar</b> → <b>+</b> → <b>Eylem Ekle</b> → ara: <b>Metni Dikte Et</b> → ekle.</li>
                {urlAdimi({ adres: listeAdresi, ad: "liste", govde: (<>alan ekle: anahtar <b>metin</b>, değer olarak <b>Dikte Edilen Metin</b>&apos;i seç.</>) })}
                <li>Ara: <b>Sonucu Göster</b> → ekle.</li>
                <li>Kısayolun adını <b>Listeye ekle</b> yap. &quot;süt ve ekmek&quot; gibi birden çok ürün söyleyebilirsin.</li>
              </ol>
            </>
          )}
        </div>
      )}
      <HataMesaji>{hata}</HataMesaji>
    </div>
  );
}
