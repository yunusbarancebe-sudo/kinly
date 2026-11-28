// Basit ev tarifleri ve kilerle eşleştirme (yapay zekâ yok, anahtar kelime eşleşmesi).
// Tuz, karabiber, su, sıvı yağ gibi temel malzemeler evde var sayılır.

export type Malzeme = { ad: string; anahtar: string[] };
export type Tarif = { ad: string; emoji: string; sure: string; malzemeler: Malzeme[]; adimlar: string };

const m = (ad: string, ...anahtar: string[]): Malzeme => ({ ad, anahtar: anahtar.length ? anahtar : [ad] });

export const TARIFLER: Tarif[] = [
  { ad: "Menemen", emoji: "🍳", sure: "15 dk", malzemeler: [m("yumurta"), m("domates"), m("biber", "biber", "sivri", "çarliston")], adimlar: "Biberi yağda kavur, doğranmış domatesi ekle, suyunu çekince yumurtaları kır ve karıştır." },
  { ad: "Omlet", emoji: "🥚", sure: "10 dk", malzemeler: [m("yumurta"), m("süt"), m("peynir", "peynir", "kaşar")], adimlar: "Yumurta ve sütü çırp, tavaya dök, peyniri serpip katla." },
  { ad: "Mercimek çorbası", emoji: "🥣", sure: "35 dk", malzemeler: [m("kırmızı mercimek", "mercimek"), m("soğan"), m("havuç"), m("patates")], adimlar: "Soğan ve havucu kavur, mercimek, patates ve suyu ekle, pişince blenderdan geçir." },
  { ad: "Ezogelin çorbası", emoji: "🥣", sure: "40 dk", malzemeler: [m("kırmızı mercimek", "mercimek"), m("bulgur"), m("pirinç"), m("soğan"), m("salça")], adimlar: "Soğanı salçayla kavur, mercimek, bulgur, pirinç ve suyu ekleyip pişir, nane ile servis et." },
  { ad: "Domates çorbası", emoji: "🍅", sure: "25 dk", malzemeler: [m("domates"), m("un"), m("tereyağı", "tereyağ"), m("süt")], adimlar: "Tereyağında unu kavur, rendelenmiş domates ve suyu ekle, sütle bağla." },
  { ad: "Makarna (domates soslu)", emoji: "🍝", sure: "20 dk", malzemeler: [m("makarna", "makarna", "spagetti", "penne"), m("domates", "domates", "salça"), m("sarımsak")], adimlar: "Makarnayı haşla; sarımsak ve domatesle sos yap, karıştır." },
  { ad: "Fırın makarna", emoji: "🧀", sure: "45 dk", malzemeler: [m("makarna"), m("süt"), m("un"), m("kaşar", "kaşar", "peynir"), m("tereyağı", "tereyağ")], adimlar: "Makarnayı haşla, beşamel yap, karıştırıp kaşarla fırınla." },
  { ad: "Pilav", emoji: "🍚", sure: "25 dk", malzemeler: [m("pirinç"), m("tereyağı", "tereyağ"), m("şehriye")], adimlar: "Şehriyeyi tereyağında kavur, pirinci ekle, sıcak suyla demle." },
  { ad: "Bulgur pilavı", emoji: "🍲", sure: "25 dk", malzemeler: [m("bulgur"), m("soğan"), m("salça", "salça", "domates"), m("biber")], adimlar: "Soğan ve biberi kavur, salça ve bulguru ekle, suyla pişir." },
  { ad: "Kuru fasulye", emoji: "🫘", sure: "60 dk", malzemeler: [m("kuru fasulye", "fasulye"), m("soğan"), m("salça")], adimlar: "Islatılmış fasulyeyi haşla; soğan ve salçayı kavurup fasulyeyle pişir." },
  { ad: "Nohut yemeği", emoji: "🫛", sure: "50 dk", malzemeler: [m("nohut"), m("soğan"), m("salça"), m("kıyma", "kıyma", "et")], adimlar: "Kıyma ve soğanı kavur, salça ve haşlanmış nohutla pişir." },
  { ad: "Karnıyarık", emoji: "🍆", sure: "60 dk", malzemeler: [m("patlıcan"), m("kıyma"), m("soğan"), m("domates"), m("biber")], adimlar: "Patlıcanları kızart, kıymalı harçla doldur, domatesle fırınla." },
  { ad: "Patates yemeği", emoji: "🥔", sure: "35 dk", malzemeler: [m("patates"), m("soğan"), m("salça"), m("biber")], adimlar: "Soğan ve biberi kavur, salça ve doğranmış patatesi ekleyip suyla pişir." },
  { ad: "Fırında tavuk ve patates", emoji: "🍗", sure: "50 dk", malzemeler: [m("tavuk", "tavuk", "but", "baget"), m("patates"), m("soğan")], adimlar: "Tavuk ve patatesleri baharat ve yağla harmanla, fırında kızart." },
  { ad: "Tavuk sote", emoji: "🍗", sure: "30 dk", malzemeler: [m("tavuk"), m("biber"), m("domates"), m("soğan")], adimlar: "Tavuğu yüksek ateşte sotele, sebzeleri ekleyip pişir." },
  { ad: "Köfte", emoji: "🧆", sure: "30 dk", malzemeler: [m("kıyma"), m("soğan"), m("ekmek", "ekmek", "galeta"), m("yumurta")], adimlar: "Malzemeleri yoğur, şekil ver, tavada ya da fırında pişir." },
  { ad: "Ispanak yemeği", emoji: "🥬", sure: "25 dk", malzemeler: [m("ıspanak"), m("soğan"), m("pirinç"), m("yoğurt")], adimlar: "Soğanı kavur, ıspanak ve biraz pirinç ekle, yoğurtla servis et." },
  { ad: "Mücver", emoji: "🥒", sure: "30 dk", malzemeler: [m("kabak"), m("yumurta"), m("un"), m("peynir", "peynir", "beyaz peynir")], adimlar: "Kabağı rendele, suyunu sık, yumurta, un ve peynirle karıştırıp kızart." },
  { ad: "Çoban salata", emoji: "🥗", sure: "10 dk", malzemeler: [m("domates"), m("salatalık"), m("biber"), m("soğan"), m("limon")], adimlar: "Hepsini küçük doğra, limon ve zeytinyağıyla karıştır." },
  { ad: "Patates salatası", emoji: "🥔", sure: "25 dk", malzemeler: [m("patates"), m("soğan", "soğan", "yeşil soğan"), m("maydanoz"), m("limon")], adimlar: "Haşlanmış patatesi doğra, yeşillik, limon ve yağla karıştır." },
  { ad: "Krep", emoji: "🥞", sure: "20 dk", malzemeler: [m("un"), m("süt"), m("yumurta")], adimlar: "Un, süt ve yumurtayı çırp, ince ince tavada pişir." },
  { ad: "Sütlaç", emoji: "🍮", sure: "45 dk", malzemeler: [m("süt"), m("pirinç"), m("şeker")], adimlar: "Pirinci haşla, süt ve şekerle koyulaşana kadar pişir." },
  { ad: "Muzlu yulaf", emoji: "🥣", sure: "5 dk", malzemeler: [m("yulaf"), m("süt"), m("muz")], adimlar: "Yulafı sütle ısıt, muz dilimleri ekle." },
  { ad: "Tost", emoji: "🥪", sure: "10 dk", malzemeler: [m("ekmek", "ekmek", "tost ekmeği"), m("kaşar", "kaşar", "peynir"), m("sucuk", "sucuk", "salam")], adimlar: "Ekmeğin arasına malzemeleri koy, tost makinesinde kızart." },
  { ad: "Cacık", emoji: "🥒", sure: "10 dk", malzemeler: [m("yoğurt"), m("salatalık"), m("sarımsak")], adimlar: "Yoğurdu suyla aç, rendelenmiş salatalık ve sarımsakla karıştır." },
];

const norm = (s: string) => s.toLocaleLowerCase("tr").normalize("NFC");

export type KilerKalemi = { name: string; quantity: number; nextExpiry: string | null; sktYakin: boolean };

export type TarifOnerisi = {
  tarif: Tarif;
  olan: string[];
  eksik: string[];
  oran: number;
  sktKullanir: string[]; // SKT'si yaklaşan ve tarifte kullanılan ürünler
};

export function tarifOner(kiler: KilerKalemi[]): TarifOnerisi[] {
  const elde = kiler.filter((k) => k.quantity > 0).map((k) => ({ ...k, n: norm(k.name) }));
  return TARIFLER.map((tarif) => {
    const olan: string[] = [];
    const eksik: string[] = [];
    const sktKullanir: string[] = [];
    for (const mal of tarif.malzemeler) {
      const bulunan = elde.find((k) => mal.anahtar.some((a) => k.n.includes(norm(a))));
      if (bulunan) {
        olan.push(mal.ad);
        if (bulunan.sktYakin) sktKullanir.push(bulunan.name);
      } else eksik.push(mal.ad);
    }
    return { tarif, olan, eksik, oran: olan.length / tarif.malzemeler.length, sktKullanir };
  })
    .filter((o) => o.olan.length > 0 && o.oran >= 0.5)
    .sort((a, b) => b.sktKullanir.length - a.sktKullanir.length || b.oran - a.oran || a.eksik.length - b.eksik.length);
}
