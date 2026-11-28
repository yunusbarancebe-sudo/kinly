import type { Metadata } from "next";
import { SayfaBasligi, YakindaKarti } from "@/components/sayfa-basligi";

export const metadata: Metadata = { title: "Alışveriş · kinly" };

export default function AlisverisSayfasi() {
  return (
    <>
      <SayfaBasligi baslik="Alışveriş" alt="Ailenin ortak listesi" />
      <YakindaKarti
        maddeler={[
          "Ortak alışveriş listesi",
          "Fiş okuma",
          "Linkten istek listesi (wish list)",
          "Fiyat geçmişi",
          "Siri / Kısayollar ile sesli ekleme",
        ]}
      />
    </>
  );
}
