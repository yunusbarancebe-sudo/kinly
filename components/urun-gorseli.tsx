import { kategori } from "@/lib/kiler-sabitler";

// Ürün görseli; görsel yoksa kategori emojisi gösterilir.
export function UrunGorseli({
  url,
  kategoriKodu,
  boyut = 48,
}: {
  url: string | null;
  kategoriKodu: string;
  boyut?: number;
}) {
  if (url) {
    return (
      // Open Food Facts görselleri; next/image yerine düz img (dış alan adı ayarı gerektirmesin).
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={url}
        alt=""
        width={boyut}
        height={boyut}
        loading="lazy"
        className="shrink-0 rounded-2xl bg-white object-contain p-1"
        style={{ width: boyut, height: boyut }}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center rounded-2xl bg-zemin"
      style={{ width: boyut, height: boyut, fontSize: boyut * 0.5 }}
    >
      {kategori(kategoriKodu).emoji}
    </span>
  );
}
