-- D Faz 10: ürün adı ve SKU araması için ortak metin biçimi.
-- Aranan metin ile kayıt aynı işlevden geçer; böylece kural tek yerdedir.

-- Türkçe harfler lower() öncesinde çevrilir. lower() tek başına Türkçe veritabanında
-- 'MINI' için 'mını', başka dilde 'İ' için iki karakter üretir; sonuç ortama bağlı olurdu.
-- RETURN gövdesi oluşturulurken çözümlenir: search_path'e bağlı değildir ve PostgreSQL
-- işlevi sorgunun içine açabilir. SET search_path eklemek bunu engeller.
create function public.search_text(p_value text)
returns text
language sql
immutable
parallel safe
return lower(translate(p_value, 'IİıÇçĞğÖöŞşÜüÂâÎîÛû', 'iiiccggoossuuaaiiuu'));

revoke all on function public.search_text(text)
  from public, anon, authenticated, service_role;
grant execute on function public.search_text(text) to authenticated;

comment on function public.search_text(text) is
  'Arama biçimi: küçük harf ve Türkçe karakterlerin sade karşılığı. Yalnız karşılaştırma içindir; kayıtlı ad değişmez.';
