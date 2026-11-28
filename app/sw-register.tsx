"use client";

import { useEffect } from "react";

// Service worker'ı yalnızca yayındaki sürümde kaydeder (geliştirme sırasında önbellek karışıklığı olmasın).
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .catch(() => {});
  }, []);
  return null;
}
