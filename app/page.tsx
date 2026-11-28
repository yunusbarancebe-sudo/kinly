import { KinlyLogo } from "./kinly-logo";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-16 pt-[max(4rem,env(safe-area-inset-top))] pb-[max(4rem,env(safe-area-inset-bottom))] text-center">
      <KinlyLogo size={112} className="drop-shadow-[0_12px_32px_rgba(244,124,156,0.18)]" />
      <div className="flex flex-col items-center gap-2">
        <h1 className="text-6xl font-extrabold lowercase tracking-tight text-yazi">kinly</h1>
        <p className="text-lg font-semibold text-yazi-2">Evin ve bütçenin ortak defteri</p>
      </div>
      <div className="mt-6 rounded-2xl bg-kart px-5 py-3 text-sm font-bold text-yazi">
        <span className="mr-2 inline-block h-2 w-2 rounded-full bg-vurgu align-middle" />
        Çok yakında
      </div>
    </main>
  );
}
