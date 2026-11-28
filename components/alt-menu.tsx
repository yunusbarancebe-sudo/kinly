"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

// Alt sekme menüsü: Ana Sayfa · Kiler · Alışveriş · Cüzdan · Ayarlar
const SEKMELER: { href: string; ad: string; ikon: ReactNode }[] = [
  {
    href: "/",
    ad: "Ana Sayfa",
    ikon: <path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z" />,
  },
  {
    href: "/kiler",
    ad: "Kiler",
    ikon: (
      <>
        <rect x="8" y="3.5" width="8" height="3" rx="1" />
        <rect x="6" y="8" width="12" height="12.5" rx="3.5" />
      </>
    ),
  },
  {
    href: "/alisveris",
    ad: "Alışveriş",
    ikon: (
      <>
        <path d="M5 8h14l-1.2 11a1.5 1.5 0 0 1-1.5 1.3H7.7a1.5 1.5 0 0 1-1.5-1.3z" />
        <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
      </>
    ),
  },
  {
    href: "/cuzdan",
    ad: "Cüzdan",
    ikon: (
      <>
        <rect x="3.5" y="6" width="17" height="13" rx="3" />
        <path d="M15.5 12.5h5M3.5 9.5h17" />
      </>
    ),
  },
  {
    href: "/ayarlar",
    ad: "Ayarlar",
    ikon: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="M12 3.5v2.2M12 18.3v2.2M20.5 12h-2.2M5.7 12H3.5M18 6l-1.6 1.6M7.6 16.4 6 18M18 18l-1.6-1.6M7.6 7.6 6 6" />
      </>
    ),
  },
];

export function AltMenu() {
  return <AltMenuGovde yol={usePathname()} />;
}

// Adres henüz bilinmezken (Suspense yedeği) aktif sekmesiz çizilir.
export function AltMenuGovde({ yol }: { yol: string }) {
  return (
    <nav
      aria-label="Ana menü"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-kart bg-zemin/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {SEKMELER.map((s) => {
          const aktif = s.href === "/" ? yol === "/" : yol.startsWith(s.href);
          return (
            <li key={s.href}>
              <Link
                href={s.href}
                aria-current={aktif ? "page" : undefined}
                className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-bold transition ${
                  aktif ? "text-vurgu" : "text-yazi-2"
                }`}
              >
                <svg
                  viewBox="0 0 24 24"
                  width="24"
                  height="24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  {s.ikon}
                </svg>
                {s.ad}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
