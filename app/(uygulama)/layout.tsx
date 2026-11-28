import { Suspense } from "react";
import { AltMenu, AltMenuGovde } from "@/components/alt-menu";
import { getAileliOturum } from "@/lib/aile";

// Giriş yapmış ve ailesi olan kullanıcının gördüğü iskelet: sayfa + alt menü.
export default function UygulamaDuzeni({ children }: LayoutProps<"/">) {
  return (
    <>
      <Suspense fallback={null}>
        <AileKontrolu />
      </Suspense>
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[calc(6rem+env(safe-area-inset-bottom))]">
        {children}
      </div>
      <Suspense fallback={<AltMenuGovde yol="" />}>
        <AltMenu />
      </Suspense>
    </>
  );
}

// Ailesi olmayan kullanıcıyı aile kurma/katılma ekranına gönderir. Ekrana bir şey çizmez.
async function AileKontrolu() {
  await getAileliOturum();
  return null;
}
