import type { Metadata } from "next";
import { SayfaBasligi, YakindaKarti } from "@/components/sayfa-basligi";

export const metadata: Metadata = { title: "Kiler · kinly" };

export default function KilerSayfasi() {
  return (
    <>
      <SayfaBasligi baslik="Kiler" alt="Evdeki stok, SKT ve ilaç dolabı" />
      <YakindaKarti
        maddeler={[
          "Kamerayla barkod okuyup ürün ekleme",
          "Stok ekleme / çıkarma, manuel giriş",
          "Son kullanma tarihi takibi ve bildirimi",
          "Düşük stok uyarısı",
          "İlaç dolabı",
          "Elimdekilerle tarif önerisi",
        ]}
      />
    </>
  );
}
