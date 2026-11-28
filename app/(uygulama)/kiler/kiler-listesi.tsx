"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { KilerUrunu } from "@/lib/kiler";
import { kategori, miktarMetni, sktDurumu } from "@/lib/kiler-sabitler";
import { UrunGorseli } from "@/components/urun-gorseli";

type Sekme = "kiler" | "ilac";
type Filtre = "hepsi" | "skt" | "azalan" | "biten";

export function KilerListesi({ urunler, bugun }: { urunler: KilerUrunu[]; bugun: string }) {
  const [sekme, setSekme] = useState<Sekme>("kiler");
  const [filtre, setFiltre] = useState<Filtre>("hepsi");
  const [arama, setArama] = useState("");

  const gorunen = useMemo(() => {
    const q = arama.trim().toLocaleLowerCase("tr");
    return urunler
      .filter((u) => (sekme === "ilac" ? u.isMedicine : !u.isMedicine))
      .filter((u) => {
        if (filtre === "skt") {
          const d = sktDurumu(u.nextExpiry, bugun).tur;
          return u.quantity > 0 && (d === "gecti" || d === "yakin");
        }
        if (filtre === "azalan") return u.minQuantity > 0 && u.quantity > 0 && u.quantity <= u.minQuantity;
        if (filtre === "biten") return u.quantity <= 0;
        return true;
      })
      .filter(
        (u) =>
          !q ||
          u.name.toLocaleLowerCase("tr").includes(q) ||
          (u.brand ?? "").toLocaleLowerCase("tr").includes(q),
      );
  }, [urunler, sekme, filtre, arama, bugun]);

  const ilacSayisi = urunler.filter((u) => u.isMedicine).length;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-kart p-1">
        <SekmeButonu aktif={sekme === "kiler"} onClick={() => setSekme("kiler")}>
          🫙 Kiler ({urunler.length - ilacSayisi})
        </SekmeButonu>
        <SekmeButonu aktif={sekme === "ilac"} onClick={() => setSekme("ilac")}>
          💊 İlaç dolabı ({ilacSayisi})
        </SekmeButonu>
      </div>

      <input
        type="search"
        value={arama}
        onChange={(e) => setArama(e.target.value)}
        placeholder="Ürün ara…"
        aria-label="Ürün ara"
        className="w-full rounded-2xl border-2 border-transparent bg-kart px-4 py-3 font-semibold text-yazi placeholder:text-yazi-2/60 outline-none focus:border-vurgu"
      />

      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
        {(
          [
            ["hepsi", "Hepsi"],
            ["skt", "SKT yaklaşan"],
            ["azalan", "Azalan"],
            ["biten", "Biten"],
          ] as [Filtre, string][]
        ).map(([kod, ad]) => (
          <button
            key={kod}
            type="button"
            onClick={() => setFiltre(kod)}
            aria-pressed={filtre === kod}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold transition ${
              filtre === kod ? "bg-yazi text-zemin" : "bg-kart text-yazi-2"
            }`}
          >
            {ad}
          </button>
        ))}
      </div>

      {gorunen.length === 0 ? (
        <BosDurum
          hicUrunYok={urunler.filter((u) => (sekme === "ilac" ? u.isMedicine : !u.isMedicine)).length === 0}
          ilac={sekme === "ilac"}
        />
      ) : (
        <ul className="flex flex-col gap-2">
          {gorunen.map((u) => (
            <li key={u.id}>
              <UrunSatiri urun={u} bugun={bugun} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function UrunSatiri({ urun, bugun }: { urun: KilerUrunu; bugun: string }) {
  const skt = urun.quantity > 0 ? sktDurumu(urun.nextExpiry, bugun) : { tur: "yok" as const, metin: "" };
  const biten = urun.quantity <= 0;
  const azalan = !biten && urun.minQuantity > 0 && urun.quantity <= urun.minQuantity;

  return (
    <Link
      href={`/kiler/${urun.id}`}
      className={`flex items-center gap-3 rounded-3xl bg-kart p-3 transition active:scale-[0.99] ${biten ? "opacity-60" : ""}`}
    >
      <UrunGorseli url={urun.imageUrl} kategoriKodu={urun.category} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-extrabold">{urun.name}</p>
        <p className="truncate text-sm font-semibold text-yazi-2">
          {urun.brand ? `${urun.brand} · ` : ""}
          {kategori(urun.category).ad}
        </p>
        <div className="mt-1 flex flex-wrap gap-1.5">
          {skt.tur === "gecti" && <Rozet renk="vurgu">{skt.metin}</Rozet>}
          {skt.tur === "yakin" && <Rozet renk="vurgu-acik">{skt.metin}</Rozet>}
          {skt.tur === "normal" && <Rozet renk="sade">{skt.metin}</Rozet>}
          {azalan && <Rozet renk="vurgu-acik">Azaldı</Rozet>}
          {biten && <Rozet renk="sade">Bitti</Rozet>}
        </div>
      </div>
      <p className="shrink-0 text-right font-extrabold">{miktarMetni(urun.quantity, urun.unit)}</p>
    </Link>
  );
}

function Rozet({ renk, children }: { renk: "vurgu" | "vurgu-acik" | "sade"; children: React.ReactNode }) {
  const sinif =
    renk === "vurgu"
      ? "bg-vurgu text-zemin"
      : renk === "vurgu-acik"
        ? "bg-vurgu/20 text-vurgu"
        : "bg-zemin text-yazi-2";
  return <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${sinif}`}>{children}</span>;
}

function BosDurum({ hicUrunYok, ilac }: { hicUrunYok: boolean; ilac: boolean }) {
  return (
    <div className="rounded-3xl bg-kart p-6 text-center">
      <p className="text-4xl">{ilac ? "💊" : "🫙"}</p>
      <p className="mt-2 font-extrabold">
        {hicUrunYok ? (ilac ? "İlaç dolabı boş" : "Kiler henüz boş") : "Bu filtrede ürün yok"}
      </p>
      {hicUrunYok && (
        <p className="mt-1 text-sm font-semibold text-yazi-2">
          {ilac
            ? "İlaç eklerken \"İlaç dolabında\" kutusunu işaretle."
            : "Yukarıdan barkod okutarak ya da elle ilk ürününü ekle."}
        </p>
      )}
    </div>
  );
}

function SekmeButonu({
  aktif,
  onClick,
  children,
}: {
  aktif: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={aktif}
      className={`rounded-xl px-3 py-2.5 text-sm font-extrabold transition ${aktif ? "bg-zemin text-yazi" : "text-yazi-2"}`}
    >
      {children}
    </button>
  );
}
