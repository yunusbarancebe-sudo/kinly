import type { Metadata } from "next";
import { KinlyLogo } from "@/app/kinly-logo";
import { Kart } from "@/components/ui";
import { GirisFormu } from "./giris-formu";

export const metadata: Metadata = { title: "Giriş · kinly" };

export default function GirisSayfasi() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-8 px-5 pt-[max(3rem,env(safe-area-inset-top))] pb-[max(3rem,env(safe-area-inset-bottom))]">
      <div className="flex flex-col items-center gap-3 text-center">
        <KinlyLogo size={80} />
        <h1 className="text-5xl font-extrabold lowercase tracking-tight">kinly</h1>
        <p className="font-semibold text-yazi-2">Evin ve bütçenin ortak defteri</p>
      </div>
      <Kart>
        <GirisFormu />
      </Kart>
    </main>
  );
}
