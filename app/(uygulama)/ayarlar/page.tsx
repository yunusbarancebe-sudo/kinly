import type { Metadata } from "next";
import { Suspense } from "react";
import { Kart } from "@/components/ui";
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { getAileliOturum, getAileUyeleri } from "@/lib/aile";
import { DavetKodu } from "./davet-kodu";
import { AdFormu } from "./ad-formu";
import { SiriKisayolu } from "./siri-kisayolu";
import { BildirimAyari } from "./bildirim-ayari";
import { createClient } from "@/lib/supabase/server";
import { cikisYap } from "./actions";

export const metadata: Metadata = { title: "Ayarlar · kinly" };

export default function AyarlarSayfasi() {
  return (
    <>
      <SayfaBasligi baslik="Ayarlar" />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-kart" />}>
        <AyarlarIcerigi />
      </Suspense>
    </>
  );
}

async function AyarlarIcerigi() {
  const { aile, role, userId, email } = await getAileliOturum();
  const uyeler = await getAileUyeleri();
  const supabase = await createClient();
  const { count } = await supabase.from("api_tokens").select("id", { count: "exact", head: true });
  const anahtarVar = (count ?? 0) > 0;

  return (
    <div className="flex flex-col gap-4">
      <Kart>
        <p className="text-sm font-bold text-yazi-2">Aile</p>
        <p className="mb-4 text-2xl font-extrabold">{aile.name}</p>
        <p className="mb-2 text-sm font-bold text-yazi-2">
          Davet kodu: eşin ya da aile üyen bu kodla katılabilir.
        </p>
        <DavetKodu kod={aile.inviteCode} kurucuMu={role === "owner"} />
      </Kart>

      <Kart>
        <p className="mb-3 text-sm font-bold text-yazi-2">Aile üyeleri ({uyeler.length})</p>
        <ul className="flex flex-col gap-3">
          {uyeler.map((u) => (
            <li key={u.userId} className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-zemin text-lg font-extrabold text-vurgu">
                {(u.displayName ?? "?").charAt(0).toLocaleUpperCase("tr")}
              </span>
              <span className="flex-1 font-bold">
                {u.displayName ?? "İsimsiz"}
                {u.userId === userId && <span className="font-semibold text-yazi-2"> (sen)</span>}
              </span>
              {u.role === "owner" && (
                <span className="rounded-full bg-zemin px-3 py-1 text-xs font-bold text-yazi-2">
                  Kurucu
                </span>
              )}
            </li>
          ))}
        </ul>
      </Kart>

      <Kart>
        <p className="mb-2 font-extrabold">🔔 Bildirimler</p>
        <BildirimAyari />
      </Kart>

      <Kart>
        <p className="mb-2 font-extrabold">⚡ Kısayollar: banka bildirimi ve Siri</p>
        <SiriKisayolu varMi={anahtarVar} />
      </Kart>

      <Kart>
        <p className="text-sm font-bold text-yazi-2">Hesap</p>
        <p className="mb-4 font-bold break-all">{email}</p>
        <div className="mb-4">
          <AdFormu mevcutAd={uyeler.find((u) => u.userId === userId)?.displayName ?? null} />
        </div>
        <form action={cikisYap}>
          <button
            type="submit"
            className="w-full rounded-2xl border-2 border-yazi-2/30 px-5 py-3 font-bold text-yazi transition active:scale-[0.98]"
          >
            Çıkış yap
          </button>
        </form>
      </Kart>
    </div>
  );
}
