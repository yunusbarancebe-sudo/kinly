"use client";

import { useEffect, useState, useTransition } from "react";
import { bildirimAboneliginiSil, bildirimAboneOl } from "./actions";

function anahtarCoz(b64: string) {
  const dolgu = "=".repeat((4 - (b64.length % 4)) % 4);
  const ham = atob((b64 + dolgu).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(ham, (c) => c.charCodeAt(0));
}

type Durum = "yukleniyor" | "desteklenmiyor" | "ana-ekran-gerekli" | "kapali" | "acik" | "engelli";

export function BildirimAyari() {
  const [durum, setDurum] = useState<Durum>("yukleniyor");
  const [mesaj, setMesaj] = useState<string | null>(null);
  const [bekliyor, start] = useTransition();
  const vapid = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

  useEffect(() => {
    (async () => {
      const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
      const anaEkran = window.matchMedia("(display-mode: standalone)").matches;
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !vapid) {
        setDurum(ios && !anaEkran ? "ana-ekran-gerekli" : "desteklenmiyor");
        return;
      }
      if (Notification.permission === "denied") return setDurum("engelli");
      const kayit = await navigator.serviceWorker.getRegistration();
      const abone = await kayit?.pushManager.getSubscription();
      setDurum(abone ? "acik" : "kapali");
    })().catch(() => setDurum("desteklenmiyor"));
  }, [vapid]);

  const ac = () =>
    start(async () => {
      setMesaj(null);
      try {
        const izin = await Notification.requestPermission();
        if (izin !== "granted") {
          setDurum(izin === "denied" ? "engelli" : "kapali");
          return;
        }
        const kayit = await navigator.serviceWorker.ready;
        const abone = await kayit.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: anahtarCoz(vapid!) });
        const j = abone.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
        const hata = await bildirimAboneOl({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth });
        if (hata) setMesaj(hata);
        else {
          setDurum("acik");
          setMesaj("Bildirimler açık ✓ Her sabah 09:00'da gerekirse özet gelir.");
        }
      } catch {
        setMesaj("Bildirim açılamadı. Uygulamayı ana ekrandan açtığından emin ol.");
      }
    });

  const kapat = () =>
    start(async () => {
      const kayit = await navigator.serviceWorker.getRegistration();
      const abone = await kayit?.pushManager.getSubscription();
      if (abone) {
        await bildirimAboneliginiSil(abone.endpoint);
        await abone.unsubscribe();
      }
      setDurum("kapali");
      setMesaj(null);
    });

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-semibold text-yazi-2">
        Her sabah: SKT&apos;si bugün/yarın dolan ürünler, ödeme günü gelen faturalar ve azalan ürünler (varsa).
      </p>
      {durum === "ana-ekran-gerekli" && (
        <p className="rounded-2xl bg-zemin p-3 text-sm font-bold">
          iPhone&apos;da bildirimler için kinly&apos;yi önce ana ekrana ekle (Safari → Paylaş → Ana Ekrana Ekle), sonra oradan açıp buraya gel.
        </p>
      )}
      {durum === "desteklenmiyor" && <p className="text-sm font-bold text-yazi-2">Bu cihaz/tarayıcı bildirimleri desteklemiyor.</p>}
      {durum === "engelli" && (
        <p className="text-sm font-bold text-vurgu">Bildirim izni kapalı. Telefon ayarlarından kinly için bildirimlere izin ver.</p>
      )}
      {durum === "kapali" && (
        <button type="button" disabled={bekliyor} onClick={ac} className="rounded-2xl bg-vurgu px-4 py-3 font-extrabold text-zemin disabled:opacity-60">
          {bekliyor ? "Açılıyor…" : "🔔 Bu telefonda bildirimleri aç"}
        </button>
      )}
      {durum === "acik" && (
        <button type="button" disabled={bekliyor} onClick={kapat} className="rounded-2xl bg-zemin px-4 py-3 font-extrabold disabled:opacity-60">
          {bekliyor ? "Kapatılıyor…" : "🔕 Bu telefonda bildirimleri kapat"}
        </button>
      )}
      {mesaj && <p className="text-sm font-bold text-yazi-2">{mesaj}</p>}
    </div>
  );
}
