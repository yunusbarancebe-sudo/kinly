// Supabase bağlantı bilgileri (.env.local ve Vercel ortam değişkenlerinden gelir).
// Bu iki değer zaten tarayıcıya açık olacak şekilde tasarlanmıştır; gizli anahtar burada YOK.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

export const supabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY);
