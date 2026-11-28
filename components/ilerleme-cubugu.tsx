// Bütçe/harcama çubuğu. Limit varsa %80'de turuncu-pembe, aşınca tam vurgu rengi.
export function IlerlemeCubugu({ oran, limitli }: { oran: number; limitli: boolean }) {
  const yuzde = Math.max(0, Math.min(100, oran * 100));
  const renk = !limitli ? "bg-yazi-2/60" : oran >= 1 ? "bg-vurgu" : oran >= 0.8 ? "bg-vurgu/70" : "bg-yazi";
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-zemin" role="presentation">
      <div className={`h-full rounded-full ${renk}`} style={{ width: `${yuzde}%` }} />
    </div>
  );
}
