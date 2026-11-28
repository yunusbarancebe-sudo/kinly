import type { ReactNode } from "react";

export function SayfaBasligi({ baslik, alt }: { baslik: string; alt?: ReactNode }) {
  return (
    <header className="mb-6">
      <h1 className="text-3xl font-extrabold tracking-tight">{baslik}</h1>
      {alt && <p className="mt-1 font-semibold text-yazi-2">{alt}</p>}
    </header>
  );
}

export function YakindaKarti({ maddeler }: { maddeler: string[] }) {
  return (
    <div className="rounded-3xl bg-kart p-5">
      <p className="mb-3 flex items-center gap-2 text-sm font-extrabold text-vurgu">
        <span className="inline-block h-2 w-2 rounded-full bg-vurgu" />
        Çok yakında
      </p>
      <ul className="flex flex-col gap-2 font-semibold text-yazi">
        {maddeler.map((m) => (
          <li key={m} className="flex gap-2">
            <span className="text-yazi-2">•</span>
            {m}
          </li>
        ))}
      </ul>
    </div>
  );
}
