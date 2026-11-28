import type { ComponentProps, ReactNode } from "react";

// Kinly'nin ortak arayüz parçaları (marka renkleriyle).

export function Kart({ className = "", ...props }: ComponentProps<"div">) {
  return <div className={`rounded-3xl bg-kart p-5 ${className}`} {...props} />;
}

export function Etiket({ children, htmlFor }: { children: ReactNode; htmlFor: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-bold text-yazi-2">
      {children}
    </label>
  );
}

export function Girdi({ className = "", ...props }: ComponentProps<"input">) {
  return (
    <input
      className={`w-full rounded-2xl border-2 border-transparent bg-zemin px-4 py-3.5 text-base font-semibold text-yazi placeholder:text-yazi-2/50 outline-none transition focus:border-vurgu ${className}`}
      {...props}
    />
  );
}

export function Secim({ className = "", ...props }: ComponentProps<"select">) {
  return (
    <select
      className={`w-full appearance-none rounded-2xl border-2 border-transparent bg-zemin bg-[length:16px] bg-[right_1rem_center] bg-no-repeat px-4 py-3.5 pr-10 text-base font-semibold text-yazi outline-none transition focus:border-vurgu ${className}`}
      style={{
        backgroundImage:
          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23A9C4B8' stroke-width='3' stroke-linecap='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
      }}
      {...props}
    />
  );
}

export function AnaButon({ className = "", ...props }: ComponentProps<"button">) {
  return (
    <button
      className={`w-full rounded-2xl bg-vurgu px-5 py-3.5 text-base font-extrabold text-zemin transition active:scale-[0.98] disabled:opacity-60 ${className}`}
      {...props}
    />
  );
}

export function IkincilButon({ className = "", ...props }: ComponentProps<"button">) {
  return (
    <button
      className={`w-full rounded-2xl border-2 border-yazi-2/30 px-5 py-3 text-base font-bold text-yazi transition active:scale-[0.98] disabled:opacity-60 ${className}`}
      {...props}
    />
  );
}

export function HataMesaji({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-2xl bg-vurgu/15 px-4 py-3 text-sm font-bold text-vurgu">
      {children}
    </p>
  );
}
