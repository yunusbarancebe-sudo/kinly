// Kinly service worker.
// Sayfalar her zaman internetten istenir (aile verisi önbelleğe alınmaz).
// Bağlantı yoksa "İnternet bağlantısı yok" sayfası gösterilir.
// Bildirimler (SKT, düşük stok) sonraki fazlarda buraya eklenecek.
const CACHE = "kinly-v2";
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
