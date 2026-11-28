"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useActionState, useState, useTransition } from "react";
import { BarkodOkuyucu } from "@/components/barkod-okuyucu";
import { AnaButon, Etiket, Girdi, HataMesaji, Kart } from "@/components/ui";
import { UrunGorseli } from "@/components/urun-gorseli";
import { FotoYukle } from "@/components/foto-yukle";
import { barkodAra, urunEkle, type FormDurumu } from "../actions";
import { UrunAlanlari, type UrunVarsayilan } from "../urun-alanlari";

const BOS: FormDurumu = {};

export function YeniUrunFormu({ familyId }: { familyId: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const [taraniyor, setTaraniyor] = useState(params.get("tara") === "1");
  const [araniyor, startArama] = useTransition();
  const [bilgi, setBilgi] = useState<string | null>(null);
  const [onDolu, setOnDolu] = useState<UrunVarsayilan & { gorsel?: string | null }>({});
  const [formAnahtari, setFormAnahtari] = useState(0);
  const [durum, gonder, kaydediliyor] = useActionState(urunEkle, BOS);

  function barkodOkundu(barkod: string) {
    setTaraniyor(false);
    setBilgi(null);
    startArama(async () => {
      const sonuc = await barkodAra(barkod);
      if (sonuc.tur === "mevcut") {
        router.push(`/kiler/${sonuc.id}?mevcut=1`);
        return;
      }
      if (sonuc.tur === "bulundu") {
        setOnDolu({
          ad: sonuc.ad,
          marka: sonuc.marka,
          barkod: sonuc.barkod,
          kategori: sonuc.kategori,
          ilac: sonuc.kategori === "ilac",
          gorsel: sonuc.gorsel,
        });
        setBilgi("Ürün bulundu ✓ Bilgileri kontrol et, miktarı ve SKT'yi yazıp kaydet.");
      } else if (sonuc.tur === "yok") {
        setOnDolu({ barkod: sonuc.barkod });
        setBilgi("Bu barkod ürün veritabanında yok. Adını bir kez yaz; sonraki okutmalarda kinly hatırlar.");
      } else {
        setBilgi(sonuc.mesaj);
      }
      setFormAnahtari((k) => k + 1);
    });
  }

  return (
    <>
      {taraniyor && <BarkodOkuyucu onOkundu={barkodOkundu} onKapat={() => setTaraniyor(false)} />}

      <button
        type="button"
        onClick={() => setTaraniyor(true)}
        disabled={araniyor}
        className="mb-4 w-full rounded-2xl border-2 border-dashed border-vurgu/60 px-4 py-3.5 font-extrabold text-vurgu disabled:opacity-60"
      >
        {araniyor ? "Ürün aranıyor…" : "📷 Barkod okut"}
      </button>

      {bilgi && (
        <p className="mb-4 rounded-2xl bg-kart px-4 py-3 text-sm font-bold text-yazi">{bilgi}</p>
      )}

      <Kart>
        <form key={formAnahtari} action={gonder} className="flex flex-col gap-4">
          {onDolu.gorsel && (
            <div className="flex items-center gap-3">
              <UrunGorseli url={onDolu.gorsel} kategoriKodu={onDolu.kategori ?? "diger"} boyut={72} />
              <p className="text-sm font-semibold text-yazi-2">Görsel: Open Food Facts</p>
              <input type="hidden" name="gorsel" value={onDolu.gorsel} />
            </div>
          )}
          {!onDolu.gorsel && <FotoYukle familyId={familyId} />}

          <UrunAlanlari v={onDolu} />

          <div className="grid grid-cols-2 gap-3 rounded-2xl bg-zemin/60 p-3">
            <p className="col-span-2 text-sm font-extrabold text-yazi">Şu an evde ne kadar var?</p>
            <div>
              <Etiket htmlFor="miktar">Miktar</Etiket>
              <Girdi id="miktar" name="miktar" inputMode="decimal" defaultValue="1" />
            </div>
            <div>
              <Etiket htmlFor="skt">SKT (varsa)</Etiket>
              <Girdi id="skt" name="skt" type="date" className="px-3" />
            </div>
          </div>

          <HataMesaji>{durum.hata}</HataMesaji>
          <AnaButon type="submit" disabled={kaydediliyor || araniyor}>
            {kaydediliyor ? "Kaydediliyor…" : "Kilere ekle"}
          </AnaButon>
        </form>
      </Kart>
    </>
  );
}
