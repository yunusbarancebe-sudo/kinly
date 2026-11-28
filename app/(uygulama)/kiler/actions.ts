"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { BIRIMLER, KATEGORILER } from "@/lib/kiler-sabitler";
import { SUPABASE_URL } from "@/lib/supabase/env";

// ---------- Yardımcılar ----------

async function aileliIstemci() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) redirect("/giris");
  return supabase;
}

function hataMetni(error: { code?: string; message: string }, varsayilan: string) {
  if (error.code === "P0001") return error.message;
  return varsayilan;
}

function metin(formData: FormData, ad: string, max: number): string {
  return String(formData.get(ad) ?? "").trim().slice(0, max);
}

function sayi(formData: FormData, ad: string): number | null {
  const ham = String(formData.get(ad) ?? "").trim().replace(",", ".");
  if (!ham) return null;
  const n = Number(ham);
  return Number.isFinite(n) ? n : NaN;
}

function tarih(formData: FormData, ad: string): string | null {
  const t = String(formData.get(ad) ?? "").trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : null;
}

function temizBarkod(ham: string): string {
  return ham.replace(/[^0-9A-Za-z-]/g, "").slice(0, 32);
}

// Sadece Open Food Facts görselleri ve ailenin kendi yüklediği fotoğraflar kabul edilir.
const IZINLI_GORSEL = {
  test: (url: string) =>
    /^https:\/\/(images|static)\.openfoodfacts\.org\//.test(url) ||
    (Boolean(SUPABASE_URL) && url.startsWith(`${SUPABASE_URL}/storage/v1/object/public/urun-gorselleri/`)),
};

// ---------- Barkod arama ----------

export type BarkodSonucu =
  | { tur: "mevcut"; id: string; ad: string }
  | {
      tur: "bulundu";
      barkod: string;
      ad: string;
      marka: string;
      gorsel: string | null;
      kategori: string;
    }
  | { tur: "yok"; barkod: string }
  | { tur: "hata"; mesaj: string };

// Open Food Facts kategori etiketlerini bizim kategorilere eşler (kaba tahmin).
function kategoriTahmini(etiketler: string[]): string {
  const e = etiketler.join(" ");
  const kurallar: [RegExp, string][] = [
    [/dairies|milks|cheeses|yogurts|butters/, "sut"],
    [/beverages|waters|juices|sodas|teas|coffees/, "icecek"],
    [/meats|poultry|fishes|seafood/, "et"],
    [/fruits|vegetables/, "meyve-sebze"],
    [/pastas|legumes|cereals|rices|flours|pulses/, "bakliyat"],
    [/canned|sauces|condiments|tomato/, "konserve"],
    [/frozen/, "donuk"],
    [/breakfasts|spreads|honeys|jams|olives/, "kahvalti"],
    [/snacks|sweets|chocolates|biscuits|chips|confectioneries/, "atistirmalik"],
    [/spices|oils|salts|vinegars/, "baharat"],
    [/baby/, "bebek"],
  ];
  return kurallar.find(([r]) => r.test(e))?.[1] ?? "diger";
}

export async function barkodAra(hamBarkod: string): Promise<BarkodSonucu> {
  const supabase = await aileliIstemci();
  const barkod = temizBarkod(hamBarkod);
  if (barkod.length < 4) return { tur: "hata", mesaj: "Barkod okunamadı, tekrar dene." };

  // 1) Ailenin kilerinde zaten var mı?
  const { data: mevcut } = await supabase
    .from("pantry_products")
    .select("id, name")
    .eq("barcode", barkod)
    .maybeSingle();
  if (mevcut) return { tur: "mevcut", id: mevcut.id, ad: mevcut.name };

  // 2) Open Food Facts'te ara (ücretsiz, açık ürün veritabanı).
  try {
    const yanit = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(barkod)}?fields=product_name,product_name_tr,brands,image_front_small_url,image_front_url,categories_tags`,
      {
        headers: { "User-Agent": "kinly/0.1 (family pantry PWA)" },
        signal: AbortSignal.timeout(6000),
        cache: "no-store",
      },
    );
    if (!yanit.ok) return { tur: "yok", barkod };
    const veri = (await yanit.json()) as {
      status?: number;
      product?: {
        product_name?: string;
        product_name_tr?: string;
        brands?: string;
        image_front_small_url?: string;
        image_front_url?: string;
        categories_tags?: string[];
      };
    };
    const p = veri.product;
    const ad = (p?.product_name_tr || p?.product_name || "").trim();
    if (veri.status !== 1 || !p || !ad) return { tur: "yok", barkod };

    const gorsel = p.image_front_small_url || p.image_front_url || null;
    return {
      tur: "bulundu",
      barkod,
      ad: ad.slice(0, 80),
      marka: (p.brands ?? "").split(",")[0].trim().slice(0, 60),
      gorsel: gorsel && IZINLI_GORSEL.test(gorsel) ? gorsel : null,
      kategori: kategoriTahmini(p.categories_tags ?? []),
    };
  } catch {
    return { tur: "yok", barkod };
  }
}

// ---------- Ürün ekle / düzenle / sil ----------

export type FormDurumu = { hata?: string; tamam?: boolean };

function urunAlanlari(formData: FormData) {
  const name = metin(formData, "ad", 80);
  const brand = metin(formData, "marka", 60) || null;
  const barcodeHam = temizBarkod(metin(formData, "barkod", 40));
  const kategoriKodu = metin(formData, "kategori", 30);
  const birim = metin(formData, "birim", 10);
  const minQuantity = sayi(formData, "minMiktar");
  const isMedicine = formData.get("ilac") === "on";
  const gorsel = metin(formData, "gorsel", 500);
  const note = metin(formData, "not", 300) || null;

  if (!name) return { hata: "Ürün adını yaz." } as const;
  if (minQuantity !== null && (Number.isNaN(minQuantity) || minQuantity < 0)) {
    return { hata: "Uyarı sınırı geçerli bir sayı olmalı." } as const;
  }
  return {
    alanlar: {
      name,
      brand,
      barcode: barcodeHam.length >= 4 ? barcodeHam : null,
      category: KATEGORILER.some((k) => k.kod === kategoriKodu) ? kategoriKodu : "diger",
      unit: BIRIMLER.some((b) => b.kod === birim) ? birim : "adet",
      min_quantity: minQuantity ?? 0,
      is_medicine: isMedicine || kategoriKodu === "ilac",
      image_url: IZINLI_GORSEL.test(gorsel) ? gorsel : null,
      note,
    },
  } as const;
}

export async function urunEkle(_o: FormDurumu, formData: FormData): Promise<FormDurumu> {
  const supabase = await aileliIstemci();
  const sonuc = urunAlanlari(formData);
  if ("hata" in sonuc) return { hata: sonuc.hata };

  const ilkMiktar = sayi(formData, "miktar");
  const skt = tarih(formData, "skt");
  if (ilkMiktar !== null && (Number.isNaN(ilkMiktar) || ilkMiktar < 0)) {
    return { hata: "Miktar geçerli bir sayı olmalı." };
  }

  const { data, error } = await supabase
    .from("pantry_products")
    .insert(sonuc.alanlar)
    .select("id")
    .single();

  if (error) {
    if (error.code === "23505" && sonuc.alanlar.barcode) {
      const { data: var_ } = await supabase
        .from("pantry_products")
        .select("id")
        .eq("barcode", sonuc.alanlar.barcode)
        .maybeSingle();
      if (var_) redirect(`/kiler/${var_.id}`);
    }
    return { hata: "Ürün eklenemedi. Tekrar dene." };
  }

  if (ilkMiktar && ilkMiktar > 0) {
    const { error: stokHatasi } = await supabase.rpc("pantry_add_stock", {
      p_product: data.id,
      p_quantity: ilkMiktar,
      p_expires_on: skt,
    });
    if (stokHatasi) redirect(`/kiler/${data.id}`);
  }

  redirect(`/kiler/${data.id}`);
}

export async function urunGuncelle(_o: FormDurumu, formData: FormData): Promise<FormDurumu> {
  const supabase = await aileliIstemci();
  const id = metin(formData, "id", 36);
  const sonuc = urunAlanlari(formData);
  if ("hata" in sonuc) return { hata: sonuc.hata };

  // Görsel alanı formda yoksa mevcut görseli silme.
  const { image_url, ...digerleri } = sonuc.alanlar;
  const guncelleme = formData.has("gorsel") ? { ...digerleri, image_url } : digerleri;

  const { error } = await supabase.from("pantry_products").update(guncelleme).eq("id", id);
  if (error) {
    if (error.code === "23505") return { hata: "Bu barkodla kayıtlı başka bir ürün var." };
    return { hata: "Kaydedilemedi. Tekrar dene." };
  }
  refresh();
  return { tamam: true };
}

export async function urunSil(id: string) {
  const supabase = await aileliIstemci();
  await supabase.from("pantry_products").delete().eq("id", id);
  redirect("/kiler");
}

// ---------- Stok ----------

export async function stokEkle(_o: FormDurumu, formData: FormData): Promise<FormDurumu> {
  const supabase = await aileliIstemci();
  const id = metin(formData, "id", 36);
  const miktar = sayi(formData, "miktar");
  const skt = tarih(formData, "skt");
  if (!miktar || Number.isNaN(miktar) || miktar <= 0) return { hata: "Miktar sıfırdan büyük olmalı." };

  const { error } = await supabase.rpc("pantry_add_stock", {
    p_product: id,
    p_quantity: miktar,
    p_expires_on: skt,
  });
  if (error) return { hata: hataMetni(error, "Stok eklenemedi. Tekrar dene.") };

  // İsteğe bağlı: birim fiyat girildiyse fiyat geçmişine kaydet.
  const fiyat = sayi(formData, "fiyat");
  if (fiyat && !Number.isNaN(fiyat) && fiyat > 0 && fiyat <= 10_000_000) {
    const { data: urun } = await supabase.from("pantry_products").select("name").eq("id", id).maybeSingle();
    if (urun) {
      await supabase.from("price_records").insert({
        product_id: id,
        product_name: urun.name,
        price: Math.round(fiyat * 100) / 100,
        store: metin(formData, "magaza", 60) || null,
      });
    }
  }
  refresh();
  return { tamam: true };
}

export async function stokArttir(id: string, miktar: number) {
  const supabase = await aileliIstemci();
  await supabase.rpc("pantry_add_stock", { p_product: id, p_quantity: miktar, p_expires_on: null });
  refresh();
}

export async function stokDus(id: string, miktar: number, neden: "consume" | "waste" | "adjust") {
  const supabase = await aileliIstemci();
  const { error } = await supabase.rpc("pantry_remove_stock", {
    p_product: id,
    p_quantity: miktar,
    p_reason: neden,
  });
  refresh();
  return error ? hataMetni(error, "Stok düşülemedi.") : null;
}

export async function partiyiKaldir(partiId: string, neden: "consume" | "waste") {
  const supabase = await aileliIstemci();
  const { error } = await supabase.rpc("pantry_remove_batch", { p_batch: partiId, p_reason: neden });
  refresh();
  return error ? hataMetni(error, "Kaldırılamadı.") : null;
}
