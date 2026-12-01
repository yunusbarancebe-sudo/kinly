import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Veri erişim katmanı: oturum ve aile bilgisi tek yerden okunur.

export type Aile = {
  id: string;
  name: string;
  inviteCode: string;
  donemGunu: number; // cüzdan ayının başladığı gün (maaş günü); 1 = takvim ayı
};

export type Oturum = {
  userId: string;
  email: string | null;
  role: "owner" | "member" | null;
  aile: Aile | null;
};

// Giriş yapmış kullanıcıyı ve ailesini döner. Giriş yoksa /giris'e yönlendirir.
// Aynı istek içinde birden çok çağrılsa da veritabanına bir kez gider.
export const getOturum = cache(async (): Promise<Oturum> => {
  // Oturum kontrolü saat bilgisine (Date.now) bakar; bu yüzden sayfa önceden
  // hazırlanırken (prerender) değil, her zaman gerçek istek anında çalışmalı.
  await connection();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) redirect("/giris");

  const { data: uyelik, error } = await supabase
    .from("family_members")
    .select("role, families(id, name, invite_code, month_start_day)")
    .eq("user_id", claims.sub)
    .maybeSingle();

  if (error) throw new Error(`Aile bilgisi okunamadı: ${error.message}`);

  const family = (uyelik?.families ?? null) as unknown as {
    id: string;
    name: string;
    invite_code: string;
    month_start_day: number | null;
  } | null;

  return {
    userId: claims.sub,
    email: typeof claims.email === "string" ? claims.email : null,
    role: (uyelik?.role as Oturum["role"]) ?? null,
    aile: family
      ? {
          id: family.id,
          name: family.name,
          inviteCode: family.invite_code,
          donemGunu: Number(family.month_start_day ?? 1) || 1,
        }
      : null,
  };
});

// Ailesi olan kullanıcıyı döner; ailesi yoksa /aile (kur/katıl) ekranına yönlendirir.
export async function getAileliOturum(): Promise<Oturum & { aile: Aile }> {
  const oturum = await getOturum();
  if (!oturum.aile) redirect("/aile");
  return oturum as Oturum & { aile: Aile };
}

export type Uye = {
  userId: string;
  displayName: string | null;
  role: "owner" | "member";
  joinedAt: string;
};

export const getAileUyeleri = cache(aileUyeleriniOku);

async function aileUyeleriniOku(): Promise<Uye[]> {
  const { aile } = await getAileliOturum();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("family_members")
    .select("user_id, role, joined_at, profiles(display_name)")
    .eq("family_id", aile.id)
    .order("joined_at");

  if (error) throw new Error(`Üyeler okunamadı: ${error.message}`);

  return (data ?? []).map((row) => {
    const profile = row.profiles as unknown as { display_name: string | null } | null;
    return {
      userId: row.user_id as string,
      displayName: profile?.display_name ?? null,
      role: row.role as Uye["role"],
      joinedAt: row.joined_at as string,
    };
  });
}
