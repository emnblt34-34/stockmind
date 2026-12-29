# Anlamlı doğrulama planı

**D sonrası geliştirme (28 Aralık 2026):** T28–T35 eklendi ve yerelde geçti. On iki paketin hepsi son kodla tek koşuda çalıştı; sayılar ve kanıtlar [geliştirme kaydında](devir/gelistirme-1.md).

**Durum (28 Aralık 2026):** T01–T21 ve T24–T27 yerelde geçti. **T22 E'de, T23 F'de çalıştırılacak; ikisi de henüz yapılmadı.** D15'te on kabul paketi son kodla tek koşuda yeniden çalıştırıldı: 232 kontrol geçti. Bütün sonuçlar yerel Next.js ve PostgreSQL içindir; uzak ortam kanıtı değildir. Ayrıntı: [D15 devri](devir/faz-15.md).

| Test | İlk kabul | Ne denendi | D15'teki kanıt |
|---|---|---|---|
| T01 | D4 | 25 kontrol: gerçek giriş, çıkışta DB oturumunun silinmesi | [giris](dogrulama/faz-15/giris-sonuclar.json) |
| T02 | D4 | Anonim ve izinsiz oturum; HTTP ve doğrudan DB | [giris](dogrulama/faz-15/giris-sonuclar.json) |
| T03 | D6 | Aynı SKU, farklı harf ve boşluk | [urun](dogrulama/faz-15/urun-sonuclar.json) |
| T04 | D6–D9 | Boş ad, geçersiz sayı ve miktar | [urun](dogrulama/faz-15/urun-sonuclar.json) |
| T05 | D8 | 0 + 20 − 7 = 13, iki hareket | [hareket](dogrulama/faz-15/hareket-sonuclar.json) |
| T06 | D8 | 5 − 8 reddi | [hareket](dogrulama/faz-15/hareket-sonuclar.json) |
| T07 | D8 | Gerçek eş zamanlı iki çıkış; 30 yarış | [hareket](dogrulama/faz-15/hareket-sonuclar.json) |
| T08 | D7–D9 | Aynı istek iki ve beş kez | [hareket](dogrulama/faz-15/hareket-sonuclar.json) |
| T09 | D7–D9 | Aynı kimlik, farklı içerik | [hareket](dogrulama/faz-15/hareket-sonuclar.json) |
| T10 | D7–D9 | Geçersiz miktar, arşivli ürün | [hareket](dogrulama/faz-15/hareket-sonuclar.json) |
| T11 | D7–D9 | Bakiyeyi doğrudan değiştirme | [hareket](dogrulama/faz-15/hareket-sonuclar.json) |
| T12 | D10 | Filtre, gün sınırı, sayfalama; 19 kontrol | [liste](dogrulama/faz-15/liste-sonuclar.json) |
| T13 | D13 | CSV karakterleri ve formül; 20 kontrol | [rapor](dogrulama/faz-15/rapor-sonuclar.json) |
| T14 | D11 | Kart ve grafik, elle hesapla aynı | [panel](dogrulama/faz-15/panel-sonuclar.json) |
| T15 | D11–D12 | Eşik eşitliği üç sayfada aynı | [analiz](dogrulama/faz-15/analiz-sonuclar.json) |
| T16 | D12 | 90 çıkış → 15 adet öneri | [analiz](dogrulama/faz-15/analiz-sonuclar.json) |
| T17 | D12 | Kısa geçmiş | [analiz](dogrulama/faz-15/analiz-sonuclar.json) |
| T18 | D12 | Sıfır çıkış | [analiz](dogrulama/faz-15/analiz-sonuclar.json) |
| T19 | D12 | Açılış ve düzeltme tüketim sayılmaz | [analiz](dogrulama/faz-15/analiz-sonuclar.json) |
| T20 | D15 | Uçtan uca akış, ortasında yeniden başlatma | [butunlesik](dogrulama/faz-15/butunlesik-sonuclar.json) |
| T21 | D14 | Klavye, dar ekran, durum ekranları; 16 kontrol | [kullanilabilirlik](dogrulama/faz-15/kullanilabilirlik-sonuclar.json) |
| T24 | D5 | Kategori kuralları; 18 kontrol | [kategori](dogrulama/faz-15/kategori-sonuclar.json) |
| T25 | D9 | Gerekçesiz düzeltme, geçmişi değiştirme | [hareket](dogrulama/faz-15/hareket-sonuclar.json) |
| T26 | D12 | Yeterli stokta öneri 0 | [analiz](dogrulama/faz-15/analiz-sonuclar.json) |
| T27 | D12 | 30 tamamlanmış günün sınırları | [analiz](dogrulama/faz-15/analiz-sonuclar.json) |
| T22 | E | — | Çalıştırılmadı |
| T23 | F | — | Çalıştırılmadı |

Yerelde build geçiyor; bu T22 değildir. T22, dağıtım ortamının ayarlarıyla ve uzak migration'larla yapılır.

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
| T28 | Çoklu satış/giriş: bir satırda stok yetersiz, yanıt kayboluyor | Ya hepsi ya hiçbiri; tekrar ikinci kez sayılmaz | Geliştirme 1 |
| T29 | Sayım sürerken başka satış yapılıyor | Sayım reddedilir, yeni stok gösterilir | Geliştirme 1 |
| T30 | Sipariş: taslak, verildi, parça parça teslim, fazla teslim | Stok yalnız teslimde artar; fazlası reddedilir | Geliştirme 1 |
| T31 | Aynı taslak iki sekmede | Eski sekme yenisini ezemez | Geliştirme 1 |
| T32 | Türkçe Excel CSV'siyle toplu ürün ekleme | Hatalı satırda hiçbiri eklenmez; başlangıç stoğu hareket olur | Geliştirme 1 |
| T33 | Stok değeri raporu ve CSV'si | Elle hesaplanan değerle aynı | Geliştirme 1 |
| T34 | Şifre değiştirme, diğer oturumları kapatma | Eski oturumlar kapanır, bu oturum açık kalır | Geliştirme 1 |
| T35 | Güvenlik denemesi: yetkisiz erişim, sahte istek, enjeksiyon, doğrudan veritabanı | Hepsi reddedilir; kayıtlar değişmez | Geliştirme 1 |
| T36 | Fatura: KDV toplamı, stok etkisi, aynı fatura, yetersiz stok, iptal | Elle hesapla aynı; ikinci kayıt ve yetersiz satış reddedilir; iptal stoğu geri alır | Geliştirme 1 |

D4–D15 boyunca uygulama yerel PostgreSQL ile çalışır. T01–T02'yi Supabase anahtarları ve hizmeti olmadan uygula. Yanlış giriş, süresi dolmuş oturum, çıkış sonrası erişim ve etkin izni kaldırılmış kullanıcıyı dene. Gerçek DB yetkilerini ve uygulama sonuçlarını ayrı kaydet. D15'te T20'yi yerel uygulama ve DB yeniden başlatıldıktan sonra tekrarla.

E aşamasında T22'ye ek olarak Supabase Auth ile T01–T02'yi, anonim HTTP erişimini ve T07–T08 dahil kritik stok kontrollerini uzak geliştirme ortamında yeniden çalıştır. Yerel sonuçları uzak ortam kanıtı olarak kullanma.

D4 gibi ifadeler D aşamasının ilgili fazını gösterir. E ve F numaralı faz değildir.

Kritik iş kuralları otomatik testle desteklenir. Görsel/etkileşim kontrolleri gerçek ekran incelemesiyle yapılır. Doküman düzenlemeleri için anlamsız uygulama testleri yazılmaz.

Demo verisinde bir kaç ürün ve elle hesaplanabilir küçük hareket seti kullanılır. Analiz için 30 günlük sentetik geçmiş varsa sentetik olduğu açıkça belirtilir. Güvenlik ve stok kontrolleri geçmiyorsa faz tamamlandı sayılmaz.

C'de yalnız test planı ve araç sürümleri doğrulandı. D2'de gerçek lint, tip kontrolü, build ve yerel açılış kontrolü; D3'te gerçek yerel PostgreSQL üzerinde migration/kısıt/rol kontrolleri yapıldı. Vitest ve Playwright tam sürümleri docs/TEKNOLOJILER.md içindedir. T07 gerçek eş zamanlı iki istekle, T02/T11/T25 tam uygulama akışlarında doğrudan sunucu/DB sınırından ayrıca denenir; yalnız form veya mock testi bu ölçütleri karşılamaz.
