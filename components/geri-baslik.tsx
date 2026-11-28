import Link from "next/link";

export function GeriBaslik({ href, baslik, alt }: { href: string; baslik: string; alt?: string }) {
  return (
    <header className="mb-4 flex items-center gap-3">
      <Link href={href} aria-label="Geri" className="rounded-full bg-kart px-3 py-2 font-extrabold">
        ←
      </Link>
      <div>
        <h1 className="text-2xl font-extrabold">{baslik}</h1>
        {alt && <p className="text-sm font-semibold text-yazi-2">{alt}</p>}
      </div>
    </header>
  );
}
