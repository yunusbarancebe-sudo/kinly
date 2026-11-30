// Kinly service worker.
// Sayfalar her zaman internetten istenir (aile verisi önbelleğe alınmaz).
// Bağlantı yoksa "İnternet bağlantısı yok" sayfası gösterilir.
// Günlük push bildirimlerini gösterir (SKT, ödeme günü, azalan ürünler).
const CACHE = "kinly-v4";
const OFFLINE_URL = "/cevrimdisi";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.add(OFFLINE_URL)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(fetch(event.request).catch(() => caches.match(OFFLINE_URL)));
});

self.addEventListener("push", (event) => {
  let veri = { title: "kinly", body: "", url: "/" };
  try {
    veri = { ...veri, ...event.data.json() };
  } catch {
    if (event.data) veri.body = event.data.text();
  }
  event.waitUntil(
    self.registration.showNotification(veri.title, {
      body: veri.body,
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      data: { url: veri.url || "/" },
      tag: veri.tag || "kinly-gunluk",
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const hedef = new URL(event.notification.data?.url || "/", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((pencereler) => {
      const acik = pencereler.find((p) => p.url.startsWith(self.location.origin));
      if (acik) {
        acik.navigate(hedef);
        return acik.focus();
      }
      return self.clients.openWindow(hedef);
    }),
  );
});
