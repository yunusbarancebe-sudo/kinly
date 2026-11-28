import type { Metadata } from "next";
import { SayfaBasligi, YakindaKarti } from "@/components/sayfa-basligi";

export const metadata: Metadata = { title: "Cüzdan · kinly" };

export default function CuzdanSayfasi() {
  return (
    <>
      <SayfaBasligi baslik="Cüzdan" alt="Gelir, gider ve birikim" />
      <YakindaKarti
        maddeler={[
          "Maaş / gelir ve harcama kaydı",
          "Kategori kırılımı ve analiz",
          "Sabit giderler ve abonelikler",
          "Bütçe limiti",
          "Taksit ve kredi kartı takibi",
          "Birikim hedefleri",
          "İsraf raporu ve garanti takibi",
        ]}
      />
    </>
  );
}
