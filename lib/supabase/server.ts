import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./env";

// Sunucuda (sayfa, Server Action) kullanılan Supabase istemcisi.
// Her istek için yeniden oluşturulmalı; paylaşılmaz.
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Sayfa içinden çerez yazılamaz; oturum yenilemeyi proxy.ts yapar.
        }
      },
    },
  });
}
