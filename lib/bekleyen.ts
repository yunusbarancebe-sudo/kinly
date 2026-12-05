import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { getAileliOturum } from "@/lib/aile";

// Banka bildiriminden / Siri'den gelen, onay bekleyen harcamalar.

export type BekleyenHarcama = {
  id: string;
  tutar: number;
  yer: string;
  tarih: string;
  kategori: string | null;
  kaynak: string;
};

export const getBekleyenler = cache(async (): Promise<BekleyenHarcama[]> => {
  await getAileliOturum();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pending_expenses")
    .select("id, amount, merchant, occurred_on, category, source")
    .order("occurred_on", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw new Error(`Bekleyen harcamalar okunamadı: ${error.message}`);
  return (data ?? []).map((r) => ({
    id: r.id as string,
    tutar: Number(r.amount),
    yer: (r.merchant as string) ?? "",
    tarih: r.occurred_on as string,
    kategori: (r.category as string | null) ?? null,
    kaynak: r.source as string,
  }));
});
