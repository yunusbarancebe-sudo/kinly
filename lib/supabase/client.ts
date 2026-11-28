import { createBrowserClient } from "@supabase/ssr";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./env";

// Tarayıcıda kullanılan Supabase istemcisi (şimdilik sadece canlı güncellemeler için).
let istemci: ReturnType<typeof createBrowserClient> | null = null;

export function tarayiciIstemcisi() {
  istemci ??= createBrowserClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
  return istemci;
}
