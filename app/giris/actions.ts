"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/supabase/env";

export type GirisDurumu = { hata?: string; email?: string };

const EPOSTA_DESENI = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_SIFRE = 8;

// E-posta + şifre ile giriş ya da yeni hesap.
export async function girisYap(_onceki: GirisDurumu, formData: FormData): Promise<GirisDurumu> {
  const mod = formData.get("mod") === "kayit" ? "kayit" : "giris";
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const sifre = String(formData.get("sifre") ?? "");

  if (!supabaseConfigured) return { email, hata: "Supabase henüz bağlanmadı." };
  if (!EPOSTA_DESENI.test(email)) return { email, hata: "Geçerli bir e-posta adresi yaz." };
  if (sifre.length < MIN_SIFRE) {
    return { email, hata: `Şifre en az ${MIN_SIFRE} karakter olmalı.` };
  }

  const supabase = await createClient();

  if (mod === "kayit") {
    const { data, error } = await supabase.auth.signUp({ email, password: sifre });
    if (error) {
      if (/already registered|already exists/i.test(error.message)) {
        return { email, hata: "Bu e-postayla zaten bir hesap var. \"Giriş yap\" sekmesini kullan." };
      }
      if (error.status === 429) return { email, hata: "Çok fazla deneme oldu. Birkaç dakika bekle." };
      if (/password/i.test(error.message)) {
        return { email, hata: "Bu şifre kabul edilmedi. Daha uzun ya da farklı bir şifre dene." };
      }
      return { email, hata: "Hesap oluşturulamadı. Biraz sonra tekrar dene." };
    }
    if (!data.session) {
      // Supabase'de "Confirm email" açıksa oturum hemen açılmaz.
      return {
        email,
        hata: "Hesap oluştu ama e-posta onayı bekleniyor. Supabase'de \"Confirm email\" ayarını kapatmalısın.",
      };
    }
    redirect("/");
  }

  const { error } = await supabase.auth.signInWithPassword({ email, password: sifre });
  if (error) {
    if (error.status === 429) return { email, hata: "Çok fazla deneme oldu. Birkaç dakika bekle." };
    return { email, hata: "E-posta ya da şifre hatalı." };
  }
  redirect("/");
}
