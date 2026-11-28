"use client";

import { useEffect } from "react";
import { KinlyLogo } from "@/app/kinly-logo";

// Beklenmeyen bir hata olduğunda gösterilen ekran (uygulama çökmek yerine).
export default function HataEkrani({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center">
      <KinlyLogo size={72} />
      <h1 className="text-2xl font-extrabold">Bir şeyler ters gitti</h1>
      <p className="font-semibold text-yazi-2">
        Bu bizim hatamız. Tekrar denemek çoğu zaman işe yarar.
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-2 w-full rounded-2xl bg-vurgu px-5 py-3.5 font-extrabold text-zemin transition active:scale-[0.98]"
      >
        Tekrar dene
      </button>
      <a href="/giris" className="text-sm font-bold text-yazi-2 underline underline-offset-4">
        Giriş ekranına dön
      </a>
      {error.digest && <p className="text-xs text-yazi-2/60">Hata kodu: {error.digest}</p>}
    </main>
  );
}
