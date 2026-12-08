# StockMind: Küçük ve Orta Ölçekli İşletmeler için Akıllı Stok Yönetimi ve Veri Analizi Sistemi

**Belge durumu:** B aşamasında kapsam ve iş kuralları açısından gözden geçirilmiş proje önerisi. Son güncelleme: 8 Aralık 2026. Aşağıdaki özellikler geliştirme hedefidir; uygulama henüz geliştirilmedi veya gerçek işletmede denenmedi. Öğrencinin kendi cümleleriyle anlatımı ve danışman değerlendirmesi bekliyor.

## 1. Problem tanımı

Bu projede, ürün stoklarını düzenli olarak izlemek ve geçmiş hareketleri anlamlandırmak isteyen küçük işletmelerin kullanımına yönelik bir web uygulaması tasarlanması amaçlanmaktadır. Proje senaryosunda stok bilgilerinin dağınık kayıtlarda tutulması, mevcut miktarın kontrol edilmesini ve kritik seviyedeki ürünlerin fark edilmesini zorlaştırabilmektedir. Bu ihtiyaç bir tasarım varsayımıdır; bu çalışma kapsamında henüz işletme görüşmesi veya saha araştırması yapılmamıştır.

Sistem için temel problem, ürünün mevcut miktarı ile geçmişteki stok işlemlerinin birbiriyle tutarlı tutulmasıdır. Kullanıcı yalnızca bir stok sayısı görmemeli; bu sayının hangi giriş, çıkış ve düzeltme işlemleri sonucunda oluştuğunu da inceleyebilmelidir.

## 2. Amaç

StockMind'in amacı ürün kayıtlarını, stok hareketlerini ve temel analizleri tek bir uygulamada birleştirmektir. Kullanıcının stok giriş-çıkışlarını kaydetmesi, kritik stokları izlemesi ve geçmiş çıkış miktarlarına dayalı açıklanabilir öneriler alması hedeflenmektedir. Uygulama, ayrı kurulum gerektiren bir mobil istemci yerine web tarayıcısından kullanılacak şekilde planlanmıştır.

## 3. Hedef kullanıcı ve kullanım sınırı

İlk sürümün hedef kullanıcısı küçük bir işletmede stok takibinden sorumlu yöneticidir. Tek işletme, tek depo ve tek yetkili yönetici rolü desteklenecektir. Ürünler adet cinsinden ve tamsayı miktarlarla izlenecektir. Çalışan rolleri, çoklu depo, kilogram/litre gibi farklı birimler, muhasebe ve e-ticaret entegrasyonları başlangıç kapsamının dışındadır.

### 3.1. İşlevsel kapsam

| Kimlik | Gereksinim | Beklenen davranış |
|---|---|---|
| G01 | Yönetici erişimi | Yalnız önceden izin verilmiş yönetici verileri okuyabilir ve işlem yapabilir; oturum açmak tek başına yönetici yetkisi sağlamaz. |
| G02 | Kategori ve ürün yönetimi | Kategoriyle gruplama, ürün ekleme/düzenleme, benzersiz SKU, minimum stok ve tedarik/güvenlik günleri desteklenir. Hareketi olan ürün silinmez, arşivlenir; arşivli ürüne yeni hareket yapılmaz. |
| G03 | Açılış stoğu ve giriş | Stok pozitif tamsayı miktarlı hareketlerle artırılır. Sıfır bakiye geçerlidir; sıfır miktarlı hareket oluşturulmaz. |
| G04 | Stok çıkışı | Yetersiz stok reddedilir. Eş zamanlı ve tekrarlanan istekler negatif bakiye veya yinelenen hareket oluşturamaz. |
| G05 | Geçmiş ve sayım düzeltmesi | Hareketin ürünü, türü, miktarı, zamanı ve işlemi yapan kişi izlenir. Sayım farkı gerekçeli yeni giriş/çıkış hareketidir; geçmiş kayıt sessizce değiştirilmez veya silinmez. |
| G06 | Arama, filtre ve sayfalama | Ürün ve hareket listelerinde ilgili arama/filtreler uygulanır; sonuçlar sayfalanır. Tarih aralığı başlangıç dahil, bitiş hariç ele alınır. |
| G07 | Kontrol paneli | Aktif ürün sayısı, toplam stok adedi, kritik ürün sayısı, son hareketler ve günlük giriş/çıkış grafiği gösterilir. Ürün sayısı ile toplam adet ayrı ölçütlerdir. |
| G08 | Açıklanabilir analiz | Kritik eşik, yeterlilik süresi ve sipariş önerisi, kullanılan dönem ve hesap gerekçesiyle sunulur; veri yetersizliği ayrıca belirtilir. |
| G09 | CSV raporu | Seçili filtrelere uyan kayıtlar tüm sonuç kümesinden dışa aktarılır; yalnız açık sayfayla sınırlanmaz. Varsa satır sınırı açıklanır; Türkçe karakterler, tırnaklar ve formül başlatabilecek hücreler güvenli işlenir. |

Minimum stok, tedarik süresi ve güvenlik günü sıfır veya pozitif tamsayıdır. Mevcut stok ürün formundan doğrudan değiştirilemez. Mobil uygulama, barkod donanımı, e-fatura, ayrı iade/sipariş modülleri, otomatik satın alma ve eğitilmiş tahmin modeli kapsam dışındadır. Ayrıntılı ürün sözleşmesi [iş kurallarında](docs/IS_KURALLARI.md) tutulur.

### 3.2. Temel kullanıcı senaryoları

Aşağıdaki sayılar sentetik örneklerdir; çalışan uygulamada elde edilmiş sonuçlar değildir.

| Senaryo | Kullanıcının işlemi | Hedeflenen sonuç |
|---|---|---|
| S01 — Ürün ve açılış | Yönetici bir kategori ve benzersiz SKU ile ürün oluşturur; 20 adet açılış hareketi girer. | Bakiye 20 olur; miktarın kaynağı hareket geçmişinde görünür. |
| S02 — Normal çıkış | Yönetici 20 adet bulunan üründen 7 adet çıkarır. | Bakiye 13 olur; çıkış geçmişe tek kez yazılır. Aynı işlem kimliği ve içerikle yeniden gönderim ikinci hareket yaratmaz. |
| S03 — Yetersiz stok | Yönetici stok 5 iken 8 adet çıkış ister. | Anlaşılır hata gösterilir; stok 5 kalır ve çıkış kaydı oluşmaz. |
| S04 — Sayım farkı | Kayıtta 13 adet olan ürün fiziksel sayımda 11 bulunur; yönetici gerekçesiyle 2 adet düzeltme çıkışı girer. | Bakiye 11 olur; önceki hareketler korunur. Düzeltme normal tüketim hesabına katılmaz. |
| S05 — Geçmiş ve rapor | Yönetici bir ürün ve tarih aralığı seçip hareketleri inceler, ardından CSV alır. | Liste ve CSV aynı filtreyi kullanır; sayfalama rapordaki kayıtları eksiltmez. |
| S06 — Kritik stok ve öneri | Yönetici eşikteki bir ürünü ve 30 günlük izleme geçmişini inceler. | Eşikle aynı stok kritik gösterilir; yeterli geçmişte önerinin hesabı, eksik geçmişte “Yeterli veri yok” mesajı görünür. |

## 4. Önerilen çözüm mimarisi

Arayüzün React, Next.js, TypeScript ve Tailwind CSS ile geliştirilmesi; veritabanı ve oturum işlemleri için Supabase PostgreSQL ve Auth kullanılması planlanmaktadır. Next.js, React arayüzüyle sunucudaki veri işlemlerini aynı uygulama yapısında düzenlemek için seçilmiştir. C'nin tam paket kararları ve gerçek veritabanı sürüm kaydı [teknoloji kaydındadır](docs/TEKNOLOJILER.md); gerçek uygulama kurulumu D Faz 2'de doğrulanacaktır. [Next.js başlangıç dokümantasyonu](https://nextjs.org/docs/app/getting-started).

```mermaid
flowchart TD
    UI["Tarayıcı: Türkçe React arayüzü"] --> APP["Next.js: iş kuralları, veri erişimi ve analiz modülleri"]
    APP <--> AUTH["Supabase Auth: kimlik ve oturum"]
    APP <--> DB["PostgreSQL: ürünler, kategoriler, stok ve hareketler"]
```

Bu şema planlanan yapıyı gösterir. Arayüz, stok iş kuralları, veri erişimi ve analiz hesaplamaları tek uygulama içindeki ayrı sorumluluklar olarak düzenlenecektir. Ayrı mikroservis, kuyruk veya ek veri deposu gerekmemektedir. Tarayıcıdaki form kontrolleri kullanıcıya hızlı geri bildirim sağlayacak; işlem yetkisi ve veri geçerliliği sunucuda ve veritabanında yeniden denetlenecektir.

Supabase Auth kimlik/oturum yönetiminde, PostgreSQL satır düzeyinde güvenlik politikaları (RLS) ise veri erişiminin sınırlandırılmasında kullanılacaktır. Projenin tek yönetici kuralı ayrıca uygulanacak; her oturum açan kullanıcıya stok erişimi verilmeyecektir. [Supabase Auth](https://supabase.com/docs/guides/auth), [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security).

Ürün ve kategori bilgileri veritabanında tutulacaktır. Bakiye kontrolü, hareket kaydı ve bakiye değişikliği tek atomik veritabanı işlemiyle gerçekleştirilecektir: adımlardan biri başarısız olursa stok ve geçmiş birlikte değişmeden kalacaktır. İşlev çağırma izinleri ve yetki bağlamı açıkça sınırlandırılacaktır; RLS tek başına tüm işlev çağrılarını güvenli kabul etmek için yeterli değildir. [Supabase veritabanı işlevleri](https://supabase.com/docs/guides/database/functions).

Stok 5 iken eş zamanlı iki ayrı 4 adet çıkış isteğinde yalnız birinin başarılı olması ve son bakiyenin 1 kalması hedeflenir. Aynı işlem kimliği ve içerik tekrar gönderildiğinde ilk işlem yeniden uygulanmayacak; aynı kimlikle farklı içerik gönderildiğinde çakışma hatası verilecektir. Bu kurallar geliştirme sırasında veritabanı düzeyinde doğrulanacaktır.

Gizli anahtarlar depoya veya istemci paketine konulmayacaktır. Listeleme sayfalanacak ve gerekli sorgular için indeksler değerlendirilecektir. Türkçe alan/hata metinleri, boş/yükleniyor/başarılı durumları, klavye erişimi, dar ekran kullanımı ve ortak tablo/form bileşenleri tasarımın parçası olacaktır.

## 5. Akıllı analiz yaklaşımı

İlk sürümde akıllı analiz, açıklanabilir kurallar ve basit ortalamalarla karar desteği sağlanması anlamına gelmektedir. Ürün stoğunun belirlenen eşikte veya eşik altında olması kritik stok olarak gösterilecektir. Gözlem dönemi Europe/Istanbul takvimine göre bugün hariç son 30 tamamlanmış gündür. İşlemsiz günler de 30 günlük paydaya dahildir; yalnız normal çıkışlar tüketim hesabına katılır. Açılış, giriş ve sayım düzeltmeleri bu toplamdan dışlanır.

Tam izleme geçmişi ve sıfırdan büyük normal çıkış toplamı olduğunda hesaplar şöyledir:

- Günlük ortalama = son 30 tamamlanmış gündeki normal çıkış toplamı / 30.
- Yaklaşık stok yeterliliği = mevcut stok / günlük ortalama.
- Hedef gün = tedarik süresi + güvenlik günü.
- Önerilen sipariş = max(0, ceil(günlük ortalama × hedef gün − mevcut stok)); ceil, sonucu üst tamsayıya yuvarlar.

Sentetik örnekte 90 adet normal çıkış ve 15 adet stok; 7 gün tedarik, 3 gün güvenlik süresi için ortalama 90 / 30 = 3 adet/gündür. Yaklaşık yeterlilik 15 / 3 = 5 gün; sipariş önerisi max(0, ceil(3 × 10 − 15)) = 15 adettir. Bu örnek bir iş kuralı açıklamasıdır; gerçek işletme ölçümü değildir.

İzlemenin başlangıcı ayrı kayıtla tutulacak, ilk çıkış tarihinden çıkarılmayacaktır. 30 tamamlanmış günlük geçmiş yoksa “Yeterli veri yok”; tam geçmişte normal çıkış sıfırsa “Bu dönemde çıkış yok” gösterilecektir. Bu durumlarda yeterlilik veya sipariş miktarı uydurulmayacak, sıfıra bölme ve sonsuz gün gösterimi yapılmayacaktır. Kritik eşik uyarısı geçmiş eksik olsa da çalışacaktır.

Bu yaklaşım sabit tüketim varsayımına dayanan bir proje kuralıdır; eğitilmiş makine öğrenmesi modeli veya kesin talep tahmini değildir. Mevsimsellik, kampanya, rezervasyon, açık sipariş ve tedarik belirsizliği modellenmeyecektir. Stok çıkışı otomatik olarak satış kabul edilmeyecektir. Stok değeri gösterilirse adet × birim maliyet göstergesi olarak adlandırılacak; kâr veya muhasebe sonucu sayılmayacaktır. Öneriler otomatik sipariş oluşturmayacaktır.

## 6. Geliştirme yöntemi

Proje, öğretmenin A-F ana değerlendirme aşamalarıyla izlenecektir. A proje dosyası ve GitHub hazırlığı; B proje makalesi; C yol haritası, kesin teknoloji sürümleri ve AI kurallarıdır. Bu hazırlıklar numaralı geliştirme fazı sayılmayacaktır.

Yalnız D aşaması 15 geliştirme fazına ayrılacaktır. Her D fazı yeni bir AI sohbetinde başlatılacak; gerçek çıktı, doğrulama ve GitHub ilerlemesi kaydedilecektir. Başarılı Faz 1-14 sonunda sonraki fazın başlangıç promptu verilecek; kullanıcı aynı projede yeni sohbet açarak devam edecektir. D'nin 15. fazından sonra E üretim hazırlığı, E'den sonra F canlı yayın ve final teslim aşaması yürütülecektir. D'nin tamamlanması tek başına final tesliminin tamamlandığı anlamına gelmez.

Kullanıcının hedefi D'nin 15 fazını aynı derste sırayla çalıştırmaktır; süre erişim, kurulum ve hata giderme gereksinimlerine bağlıdır. Proje planında kodlama desteği için Codex, arayüz tasarımı için Stitch ve gerektiğinde ikinci inceleme aracı kullanımı yer almaktadır. Araç seçimi ve doğrulanabilen erişimlerin durumu C kayıtlarında tutulur; kullanılmamış bir araç kullanılmış sayılmaz. AI yardımı ve öğrencinin gerçekten yaptığı doğrulamalar [AI kullanım kaydına](docs/AI_KULLANIMI.md) uygun biçimde belgelenecektir.

## 7. Doğrulama planı

Ürün ekleme, giriş-çıkış, hareket arama ve rapor alma akışı test edilecektir. Özellikle yetersiz stok, eş zamanlı çıkış, tekrarlanan istek, arşivli ürün, hatalı miktar ve yetkisiz erişim durumları incelenecektir. CSV için filtre kapsamı, Türkçe karakterler ve güvenli hücreler; analiz için elle hesaplanabilir örnekler, kısa geçmiş, sıfır çıkış ve düzeltmelerin dışlanması doğrulanacaktır.

Bu kontroller ilgili D fazında yapılacaktır; D Faz 15 yerel bütünleşik kontrolü tamamlayacak, E aşamasında üretim build'i ve ortam ayarları, F aşamasında canlı HTTPS demo kontrol edilecektir. Ayrıntılı senaryolar [test planındadır](docs/TEST_PLANI.md). B aşamasındaki belge ve hesap kontrolleri uygulama testi yerine geçmez.

## 8. Beklenen kazanımlar ve sınırlılıklar

Beklenen kazanımlar; stok kayıtlarının tek yerde tutulması, işlemlerin izlenebilir olması ve kritik ürünlerin kolay fark edilmesidir. Bu kazanımlar proje hedefidir; henüz ölçülmüş başarı oranı veya süre tasarrufu sonucu değildir. Eğitim açısından gereksinim analizi, sürüm kontrolü, veri modeli, güvenli veri işlemleri, test ve canlıya dağıtım adımlarının öğrenilmesi amaçlanmaktadır.

Final sürümü bir eğitim demosudur. Gerçek işletme kullanımına geçmeden önce veri koruma, yedekleme, yetkilendirme, kapasite ve operasyon gereksinimleri ayrıca değerlendirilmelidir.

## Kaynaklar ve doğrulama sınırı

Bu makalede bağlantı verilen Next.js başlangıç, Supabase Auth, RLS ve veritabanı işlevleri sayfaları 8 Aralık 2026'da mimari açıklamalar için kontrol edildi. Bu B kontrolü kesin sürüm seçimi veya kurulum doğrulaması değildir. [Kaynak listesindeki](docs/KAYNAKLAR.md) ayrı B/C kayıtları, mimari kaynak kontrolü ile sonraki paket/araç kararlarını ayırır.

Ürün gereksinimleri ve analiz formülü [iş kurallarından](docs/IS_KURALLARI.md), A–F sıralaması öğretmenin [teslim şablonundan](docs/teslim/Final_Proje_Dosyasi_Sablonu.pdf), D'nin 15 faz olması kullanıcı tarafından belirlenen proje planından alınmıştır. Kullanıcı araştırması, ölçülmüş verimlilik sonucu, öğrenci anlatım onayı veya danışman imzası bu makaleyle gerçekleşmiş sayılmaz.
