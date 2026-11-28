"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/supabase/env";

export type GirisDurumu = {
  adim: "eposta" | "kod";
  email: string;
  hata?: string;
  bilgi?: string;
};

const EPOSTA_DESENI = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// 1. adım: e-postaya 6 haneli kod gönderir. Hesap yoksa otomatik oluşturulur.
export async function kodGonder(_onceki: GirisDurumu, formData: FormData): Promise<GirisDurumu> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();

  if (!supabaseConfigured) {
    return { adim: "eposta", email, hata: "Supabase henüz bağlanmadı." };
  }
  if (!EPOSTA_DESENI.test(email)) {
    return { adim: "eposta", email, hata: "Geçerli bir e-posta adresi yaz." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true },
  });

  if (error) {
    const cokFazla = error.status === 429 || /rate limit/i.test(error.message);
    return {
      adim: "eposta",
      email,
      hata: cokFazla
        ? "Kısa sürede çok fazla kod istendi. Birkaç dakika sonra tekrar dene."
        : "Kod gönderilemedi. Biraz sonra tekrar dene.",
    };
  }

  return { adim: "kod", email, bilgi: `${email} adresine bir kod gönderdik.` };
}

// 2. adım: kodu doğrular, oturumu açar ve ana sayfaya yönlendirir.
export async function koduDogrula(onceki: GirisDurumu, formData: FormData): Promise<GirisDurumu> {
  const email = onceki.email;
  const token = String(formData.get("kod") ?? "").replace(/\D/g, "");

  if (token.length < 6) {
    return { ...onceki, bilgi: undefined, hata: "E-postadaki kodun tamamını yaz." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ email, token, type: "email" });

  if (error) {
    return {
      ...onceki,
      bilgi: undefined,
      hata: "Kod hatalı ya da süresi dolmuş. Tekrar dene ya da yeni kod iste.",
    };
  }

  redirect("/");
}
