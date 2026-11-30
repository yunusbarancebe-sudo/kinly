import { sendNotification, setVapidDetails } from "web-push";
import { createClient } from "@/lib/supabase/server";

// Aile kutusuna olay yazar ve diğer aile üyelerinin telefonlarına anında push gönderir.
// Sadece sunucu işlemlerinden (Server Action) çağrılır. Hata olursa asıl işlemi bozmaz.

export type OlayTuru = "gelir" | "gider" | "odeme" | "hedef" | "alisveris" | "mesaj" | "diger";

export async function benimAdim(): Promise<string> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const uid = data?.claims?.sub;
  if (!uid) return "Biri";
  const { data: p } = await supabase.from("profiles").select("display_name").eq("id", uid).maybeSingle();
  return (p?.display_name as string | null) || "Aileden biri";
}

export async function aileyeBildir(tur: OlayTuru, baslik: string, govde?: string, url = "/bildirimler") {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("notify_family", {
      p_kind: tur,
      p_title: baslik,
      p_body: govde ?? null,
      p_url: url,
    });
    if (error || !data?.length) return;

    const acik = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    const gizli = process.env.VAPID_PRIVATE_KEY;
    if (!acik || !gizli) return;
    setVapidDetails("https://kinly-sepia.vercel.app", acik, gizli);

    const yuk = JSON.stringify({ title: baslik, body: govde ?? "", url, tag: `kinly-${tur}-${Date.now()}` });
    await Promise.allSettled(
      (data as { endpoint: string; p256dh: string; auth: string }[]).map((s) =>
        sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, yuk, { TTL: 60 * 60 * 24 }),
      ),
    );
  } catch {
    // Bildirim gitmese de asıl işlem (ör. harcama kaydı) başarılı sayılır.
  }
}
