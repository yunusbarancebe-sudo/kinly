import type { Metadata } from "next";
import { KinlyLogo } from "@/app/kinly-logo";

export const metadata: Metadata = { title: "Bağlantı yok · kinly" };

// İnternet yokken service worker bu sayfayı gösterir.
export default function CevrimdisiSayfasi() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
      <KinlyLogo size={80} />
      <h1 className="text-2xl font-extrabold">İnternet bağlantısı yok</h1>
      <p className="max-w-xs font-semibold text-yazi-2">
        Bağlantın geri geldiğinde kinly kaldığın yerden devam eder.
      </p>
    </main>
  );
}
