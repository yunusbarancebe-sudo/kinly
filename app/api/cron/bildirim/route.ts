import { createClient } from "@supabase/supabase-js";
import { sendNotification, setVapidDetails } from "web-push";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "@/lib/supabase/env";

// Vercel Cron her sabah çağırır (vercel.json). Vercel, CRON_SECRET'ı Authorization başlığında gönderir.
export async function GET(istek: Request) {
  const sir = process.env.CRON_SECRET;
  if (!sir || istek.headers.get("authorization") !== `Bearer ${sir}`) {
    return new Response("yetkisiz", { status: 401 });
  }
  const acik = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const gizli = process.env.VAPID_PRIVATE_KEY;
  if (!acik || !gizli) return new Response("VAPID anahtarları eksik", { status: 500 });
  setVapidDetails("https://kinly-sepia.vercel.app", acik, gizli);

  const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase.rpc("push_due_notifications", { p_secret: sir });
  if (error) return new Response(`hata: ${error.message}`, { status: 500 });

  let gonderilen = 0;
  for (const s of (data ?? []) as { endpoint: string; p256dh: string; auth: string; title: string; body: string }[]) {
    try {
      await sendNotification(
        { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        JSON.stringify({ title: s.title, body: s.body, url: "/" }),
        { TTL: 60 * 60 * 12 },
      );
      gonderilen++;
    } catch (e) {
      const kod = (e as { statusCode?: number }).statusCode;
      if (kod === 404 || kod === 410) {
        await supabase.rpc("push_remove_subscription", { p_secret: sir, p_endpoint: s.endpoint });
      }
    }
  }
  return new Response(`gönderildi: ${gonderilen}`, { headers: { "Cache-Control": "no-store" } });
}
