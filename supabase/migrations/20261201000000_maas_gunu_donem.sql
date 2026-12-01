-- Cüzdan ayı maaş gününe göre: aile bazında "ay başlangıç günü" (1 = takvim ayı).
alter table public.families
  add column if not exists month_start_day smallint not null default 1
  check (month_start_day between 1 and 31);

-- Ailenin herhangi bir üyesi değiştirebilir.
create or replace function public.set_month_start_day(p_day int)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_family uuid := public.my_family_id();
begin
  if v_family is null then
    raise exception 'Aile bulunamadı';
  end if;
  if p_day is null or p_day < 1 or p_day > 31 then
    raise exception 'Geçersiz gün';
  end if;
  update public.families set month_start_day = p_day where id = v_family;
end;
$$;

revoke all on function public.set_month_start_day(int) from public, anon;
grant execute on function public.set_month_start_day(int) to authenticated;
