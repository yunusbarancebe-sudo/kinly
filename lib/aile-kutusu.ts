import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { getAileliOturum } from "@/lib/aile";

export type KutuOlayi = {
  id: string;
  kind: string;
  title: string;
  body: string | null;
  url: string | null;
  createdAt: string;
  actorId: string | null;
  actorName: string | null;
  benim: boolean;
  yeni: boolean;
};

async function gorulmeZamani(uid: string): Promise<string> {
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("inbox_seen_at").eq("id", uid).maybeSingle();
  return (data?.inbox_seen_at as string | undefined) ?? new Date(0).toISOString();
}

export async function getAileKutusu(): Promise<KutuOlayi[]> {
  const { userId } = await getAileliOturum();
  const supabase = await createClient();
  const [{ data, error }, gorulme] = await Promise.all([
    supabase
      .from("family_notifications")
      .select("id, kind, title, body, url, created_at, actor_id, profiles(display_name)")
      .order("created_at", { ascending: false })
      .limit(80),
    gorulmeZamani(userId),
  ]);
  if (error) throw new Error(`Aile kutusu okunamadı: ${error.message}`);
  return (data ?? []).map((r) => {
    const p = r.profiles as unknown as { display_name: string | null } | null;
    const benim = r.actor_id === userId;
    return {
      id: r.id as string,
      kind: r.kind as string,
      title: r.title as string,
      body: (r.body as string | null) ?? null,
      url: (r.url as string | null) ?? null,
      createdAt: r.created_at as string,
      actorId: (r.actor_id as string | null) ?? null,
      actorName: p?.display_name ?? null,
      benim,
      yeni: !benim && (r.created_at as string) > gorulme,
    };
  });
}

// Başkalarının, en son bakıştan sonra eklediği olay sayısı (zil rozeti).
export const getOkunmamisSayisi = cache(async (): Promise<number> => {
  const { userId } = await getAileliOturum();
  const supabase = await createClient();
  const gorulme = await gorulmeZamani(userId);
  const { count } = await supabase
    .from("family_notifications")
    .select("id", { count: "exact", head: true })
    .gt("created_at", gorulme)
    .neq("actor_id", userId);
  return count ?? 0;
});
