# Anlamlı doğrulama planı

**Durum:** **T01–T02 yerel Next.js/PostgreSQL kapsamında geçti.** 25 kontrol grubu, gerçek Playwright/Edge ve kısıtlı PostgreSQL rolleriyle çalıştı; [D4 kanıtı](dogrulama/faz-4/sonuclar.json), [devir](devir/faz-4.md). **T24 de D5'te geçti:** 18 kontrol, [kanıt](dogrulama/faz-5/kategori-sonuclar.json), [devir](devir/faz-5.md). **T03 ile T04'ün ürün alanları D6'da geçti:** 24 kontrol, [kanıt](dogrulama/faz-6/urun-sonuclar.json), [devir](devir/faz-6.md). **T04'ün hareket miktarı ve T08–T11, açılış ile giriş için D7'de geçti:** 28 kontrol, [kanıt](dogrulama/faz-7/hareket-sonuclar.json), [devir](devir/faz-7.md). **T05–T07 ve T08–T11'in çıkış bölümü D8'de geçti:** 42 kontrol, [kanıt](dogrulama/faz-8/hareket-sonuclar.json), [devir](devir/faz-8.md). **T25 ile T04 ve T08–T11'in düzeltme bölümü D9'da geçti:** 55 kontrol, [kanıt](dogrulama/faz-9/hareket-sonuclar.json), [devir](devir/faz-9.md). **T12 D10'da geçti:** 19 kontrol, [kanıt](dogrulama/faz-10/liste-sonuclar.json), [devir](devir/faz-10.md). **T14 ve T15'in panel bölümü D11'de geçti:** 18 kontrol, [kanıt](dogrulama/faz-11/panel-sonuclar.json), [devir](devir/faz-11.md). **T16–T19, T26–T27 ve T15'in analiz bölümü D12'de geçti:** 20 kontrol, [kanıt](dogrulama/faz-12/analiz-sonuclar.json), [devir](devir/faz-12.md). **T13 D13'te geçti:** 20 kontrol, [kanıt](dogrulama/faz-13/rapor-sonuclar.json), [devir](devir/faz-13.md). **T21 D14'te geçti:** 16 kontrol, [kanıt](dogrulama/faz-14/kullanilabilirlik-sonuclar.json), [devir](devir/faz-14.md). T20, T22 ve T23 henüz çalıştırılmadı. Supabase/uzak kabul E'de yapılacak; yerel başarı uzak kanıt değildir. D2 iskelet kontrolleri ayrı kapsamdır; [Faz 2 kaydı](devir/faz-2.md).

D Faz 3, kullanıcının yerel öncelik kararıyla gerçek PostgreSQL 17.12 üzerinde tamamlandı: [SQL kısıt/rol kontrolündeki](../supabase/tests/phase3-schema.sql) **270 assertion** geçti; fixture ve geçici izinler geri alındı. Parolasız gerçek TCP isteği de reddedildi. [Yerel komutlar](LOCAL_GELISTIRME.md), [Faz 3 gerçek kayıt](devir/faz-3.md). Supabase Auth/JWT/PostgREST ve [anonim HTTP kontrolü](../scripts/check-db-anon.mjs) çalıştırılmadı. DB katmanındaki örtüşen kontroller, T02/T03/T25'in tam uygulama/sunucu akışlarını tamamlandı yapmaz. Mevcut iskeletin 16 ekran/boyut ve gezinme/klavye kontrolü ayrıca tekrar geçti.

| Kimlik | Senaryo | Beklenen sonuç | Aşama / D fazı |
|---|---|---|---|
| T01 | Yönetici giriş ve çıkışı | Girişte erişim var, çıkışta korunan işlem yok | D4 |
| T02 | Anonim veya izinsiz oturumla doğrudan veri isteği | Okuma/yazma reddedilir | D4 |
| T03 | Aynı SKU, farklı boşluk/harf biçimi | Seçilen normalleştirmeye göre tekrar engellenir | D6 |
| T04 | Boş ad, negatif eşik, geçersiz miktar | Sunucuda ve gerekiyorsa DB kısıtında reddedilir | D6-D9 |
| T05 | Stok 0; giriş 20; çıkış 7 | Stok 13; iki doğru hareket kaydı | D8 |
| T06 | Stok 5; çıkış 8 | İşlem reddi; stok 5; yeni çıkış kaydı yok | D8 |
| T07 | Stok 5; eş zamanlı iki adet 4 çıkış | Yalnız biri başarılı; stok 1 | D8 |
| T08 | Aynı işlem kimliği ve aynı istek iki kez | Tek hareket; tek stok değişikliği | D7-D9 |
| T09 | Aynı işlem kimliği, farklı içerik | Çakışma reddi; ikinci değişiklik yok | D7-D9 |
| T10 | 0/negatif/ondalıklı miktar veya arşivli ürün | İşlem reddi | D7-D9 |
| T11 | İstemciden bakiyeyi doğrudan değiştirme denemesi | Hareket süreci atlanamaz | D7-D9 |
| T12 | Filtre, tarih sınırı ve sayfalama | Sonuç/sayı/sıra tutarlı | D10 |
| T13 | CSV Türkçe, virgül, tırnak, formül başlangıcı | Güvenli ve doğru hücreler | D13 |
| T14 | Panel için elle hesaplanabilir veri | Kart ve grafikte aynı sonuç | D11 |
| T15 | Stok eşikle aynı | Kritik stok gösterilir | D11-D12 |
| T16 | 30 günde 90 çıkış; stok15; tedarik7; güvenlik3 | 3/gün, 5 gün, 15 adet öneri | D12 |
| T17 | 30 günden kısa geçmiş | Yeterli veri yok; kritik eşik çalışır | D12 |
| T18 | Tam geçmiş, sıfır normal çıkış | Çıkış yok; sıfıra bölme/sonsuz değer yok | D12 |
| T19 | Açılış/sayım düzeltmesi | Tüketim ortalamasına dahil edilmez | D12 |
| T20 | Giriş -> ürün -> hareket -> panel -> CSV | Temel uçtan uca akış çalışır | D15, F |
| T21 | Klavye, dar ekran, boş/yükleniyor/hata | Temel işlevler kullanılabilir | D14-D15 |
| T22 | Production build ve gerekli env/migration | Gerçek build başarılı, eksik ayar yok | E |
| T23 | Canlı HTTPS, auth, veri ve rapor | Gerçek demo üzerinde temel kontroller başarılı | F |
| T24 | Kategori ekleme/düzenleme; boş/tekrar ad ve bağlı ürün varken silme | Geçerli kayıt çalışır; geçersiz işlem ve ilişkiyi bozan silme reddedilir | D5 |
| T25 | Gerekçesiz düzeltme veya eski hareketi doğrudan değiştirme/silme | Geçmiş korunur; yalnız gerekçeli yeni düzeltme işlenir | D9 |
| T26 | 30 günde 90 normal çıkış, stok 40, tedarik7/güvenlik3 | max(0, ceil(30−40)) = 0; negatif sipariş önerilmez | D12 |
| T27 | Bugünkü çıkış, işlemsiz gün ve izleme başlangıcı sınırı | Bugün hariç son 30 tamamlanmış Europe/Istanbul günü kullanılır; payda 30, kısa geçmişte veri yetersiz | D12 |

D4–D15 boyunca uygulama yerel PostgreSQL ile çalışır. T01–T02'yi Supabase anahtarları ve hizmeti olmadan uygula. Yanlış giriş, süresi dolmuş oturum, çıkış sonrası erişim ve etkin izni kaldırılmış kullanıcıyı dene. Gerçek DB yetkilerini ve uygulama sonuçlarını ayrı kaydet. D15'te T20'yi yerel uygulama ve DB yeniden başlatıldıktan sonra tekrarla.

E aşamasında T22'ye ek olarak Supabase Auth ile T01–T02'yi, anonim HTTP erişimini ve T07–T08 dahil kritik stok kontrollerini uzak geliştirme ortamında yeniden çalıştır. Yerel sonuçları uzak ortam kanıtı olarak kullanma.

D4 gibi ifadeler D aşamasının ilgili fazını gösterir. E ve F numaralı faz değildir.

Kritik iş kuralları otomatik testle desteklenir. Görsel/etkileşim kontrolleri gerçek ekran incelemesiyle yapılır. Doküman düzenlemeleri için anlamsız uygulama testleri yazılmaz.

Demo verisinde bir kaç ürün ve elle hesaplanabilir küçük hareket seti kullanılır. Analiz için 30 günlük sentetik geçmiş varsa sentetik olduğu açıkça belirtilir. Güvenlik ve stok kontrolleri geçmiyorsa faz tamamlandı sayılmaz.

C'de yalnız test planı ve araç sürümleri doğrulandı. D2'de gerçek lint, tip kontrolü, build ve yerel açılış kontrolü; D3'te gerçek yerel PostgreSQL üzerinde migration/kısıt/rol kontrolleri yapıldı. Vitest ve Playwright tam sürümleri docs/TEKNOLOJILER.md içindedir. T07 gerçek eş zamanlı iki istekle, T02/T11/T25 tam uygulama akışlarında doğrudan sunucu/DB sınırından ayrıca denenir; yalnız form veya mock testi bu ölçütleri karşılamaz.
