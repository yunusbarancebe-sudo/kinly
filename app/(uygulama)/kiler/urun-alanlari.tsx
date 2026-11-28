"use client";

import { Etiket, Girdi, Secim } from "@/components/ui";
import { BIRIMLER, KATEGORILER } from "@/lib/kiler-sabitler";

export type UrunVarsayilan = {
  ad?: string;
  marka?: string;
  barkod?: string;
  kategori?: string;
  birim?: string;
  minMiktar?: number;
  ilac?: boolean;
  not?: string;
};

// Ürün ekleme ve düzenleme formlarında ortak alanlar.
export function UrunAlanlari({ v = {} }: { v?: UrunVarsayilan }) {
  return (
    <>
      <div>
        <Etiket htmlFor="ad">Ürün adı</Etiket>
        <Girdi id="ad" name="ad" defaultValue={v.ad} maxLength={80} placeholder="Örn. Yarım yağlı süt" required />
      </div>
      <div>
        <Etiket htmlFor="marka">Marka (isteğe bağlı)</Etiket>
        <Girdi id="marka" name="marka" defaultValue={v.marka} maxLength={60} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Etiket htmlFor="kategori">Kategori</Etiket>
          <Secim id="kategori" name="kategori" defaultValue={v.kategori ?? "diger"}>
            {KATEGORILER.map((k) => (
              <option key={k.kod} value={k.kod}>
                {k.emoji} {k.ad}
              </option>
            ))}
          </Secim>
        </div>
        <div>
          <Etiket htmlFor="birim">Birim</Etiket>
          <Secim id="birim" name="birim" defaultValue={v.birim ?? "adet"}>
            {BIRIMLER.map((b) => (
              <option key={b.kod} value={b.kod}>
                {b.ad}
              </option>
            ))}
          </Secim>
        </div>
      </div>
      <div>
        <Etiket htmlFor="minMiktar">Azaldı uyarısı: şu miktara inince</Etiket>
        <Girdi
          id="minMiktar"
          name="minMiktar"
          inputMode="decimal"
          defaultValue={v.minMiktar ? String(v.minMiktar) : ""}
          placeholder="Boş bırakırsan uyarı yok"
        />
      </div>
      <label className="flex items-center gap-3 rounded-2xl bg-zemin px-4 py-3.5 font-bold">
        <input type="checkbox" name="ilac" defaultChecked={v.ilac} className="h-5 w-5 accent-[#F47C9C]" />
        💊 İlaç dolabında
      </label>
      <div>
        <Etiket htmlFor="barkod">Barkod (isteğe bağlı)</Etiket>
        <Girdi id="barkod" name="barkod" inputMode="numeric" defaultValue={v.barkod} maxLength={32} />
      </div>
      <div>
        <Etiket htmlFor="not">Not (isteğe bağlı)</Etiket>
        <Girdi id="not" name="not" defaultValue={v.not} maxLength={300} placeholder="Örn. alt rafta" />
      </div>
    </>
  );
}
