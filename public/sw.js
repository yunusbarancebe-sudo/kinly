// Kinly service worker (Faz 0: temel sürüm).
// Sayfalar önce internetten istenir; bağlantı yoksa son kaydedilen açılış ekranı gösterilir.
// Bildirimler (SKT, düşük stok) sonraki fazlarda buraya eklenecek.
const CACHE = "kinly-v1";
const OFFLINE_URLS = ["/"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(OFFLINE_URLS)));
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
  event.respondWith(
    fetch(event.request).catch(() =>
      caches.match(event.request).then((res) => res || caches.match("/")),
    ),
  );
});
