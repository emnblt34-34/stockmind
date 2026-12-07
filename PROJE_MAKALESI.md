# StockMind: Küçük ve Orta Ölçekli İşletmeler için Akıllı Stok Yönetimi ve Veri Analizi Sistemi

**Belge durumu:** İlk proje önerisi taslağı. Uygulama geliştirilmiş, test edilmiş veya gerçek işletmede denenmiş gibi sonuç bildirmez. Öğrenci metni anlayarak kendi anlatımıyla gözden geçirecektir.

## 1. Problem tanımı

Bu projede, ürün stoklarını düzenli olarak izlemek ve geçmiş hareketleri anlamlandırmak isteyen küçük işletmelerin kullanımına yönelik bir web uygulaması tasarlanması amaçlanmaktadır. Proje senaryosunda stok bilgilerinin dağınık kayıtlarda tutulması, mevcut miktarın kontrol edilmesini ve kritik seviyedeki ürünlerin fark edilmesini zorlaştırabilmektedir. Bu ihtiyaç bir tasarım varsayımıdır; bu çalışma kapsamında henüz işletme görüşmesi veya saha araştırması yapılmamıştır.

Sistem için temel problem, ürünün mevcut miktarı ile geçmişteki stok işlemlerinin birbiriyle tutarlı tutulmasıdır. Kullanıcı yalnızca bir stok sayısı görmemeli; bu sayının hangi giriş, çıkış ve düzeltme işlemleri sonucunda oluştuğunu da inceleyebilmelidir.

## 2. Amaç

StockMind'in amacı ürün kayıtlarını, stok hareketlerini ve temel analizleri tek bir uygulamada birleştirmektir. Kullanıcının stok giriş-çıkışlarını kaydetmesi, kritik stokları izlemesi ve geçmiş çıkış miktarlarına dayalı açıklanabilir öneriler alması hedeflenmektedir. Uygulama, ayrı kurulum gerektiren bir mobil istemci yerine web tarayıcısından kullanılacak şekilde planlanmıştır.

## 3. Hedef kullanıcı ve kullanım sınırı

İlk sürümün hedef kullanıcısı küçük bir işletmede stok takibinden sorumlu yöneticidir. Tek işletme, tek depo ve tek yetkili yönetici rolü desteklenecektir. Ürünler adet cinsinden ve tamsayı miktarlarla izlenecektir. Çalışan rolleri, çoklu depo, kilogram/litre gibi farklı birimler, muhasebe ve e-ticaret entegrasyonları başlangıç kapsamının dışındadır.

Temel kullanıcı senaryoları:

1. Yönetici yeni bir ürünü kaydeder ve açılış stoğunu stok hareketiyle sisteme ekler.
2. Yönetici ürüne giriş veya çıkış işlemi uygular; sistem yetersiz stok gibi geçersiz işlemleri reddeder.
3. Yönetici hareketleri filtreler, rapor alır ve kritik stokları kontrol eder.
4. Yönetici yeterli veri bulunan ürünler için stok yeterlilik süresini ve sipariş önerisinin gerekçesini görür.

## 4. Önerilen çözüm mimarisi

Arayüzün React, Next.js, TypeScript ve Tailwind CSS ile geliştirilmesi; veritabanı ve oturum işlemleri için Supabase PostgreSQL ve Auth kullanılması planlanmaktadır. Arayüz, stok iş kuralları, veri erişimi ve analiz hesaplamaları ayrı sorumluluklara sahip modüller olarak düzenlenecektir. Böylece aynı kuralın farklı ekranlarda tekrar yazılması azaltılacaktır. Kesin teknoloji sürümleri kurulumdan önce C aşamasında doğrulanacaktır [K5-K10].

Ürün ve kategori bilgileri veritabanında tutulacaktır. Stok miktarını değiştiren her işlem hareket geçmişine kaydedilecektir. Bakiye kontrolü, hareket kaydı ve bakiye değişikliği tek veritabanı işlemi içinde uygulanacaktır. Yetki kontrolleri yalnız arayüzde değil, sunucu ve veritabanı düzeyinde yapılacaktır [K9-K10].

## 5. Akıllı analiz yaklaşımı

İlk sürümde akıllı analiz, açıklanabilir kurallar ve basit ortalamalarla karar desteği sağlanması anlamına gelmektedir. Ürün stoğunun belirlenen eşikte veya eşik altında olması kritik stok olarak gösterilecektir. Yeterli veri bulunan ürünlerde son 30 tamamlanmış gündeki normal çıkışlar üzerinden günlük ortalama hesaplanacaktır.

Mevcut stok bu ortalamaya bölünerek yaklaşık yeterlilik süresi üretilecek; tedarik ve güvenlik günleri kullanılarak önerilen sipariş miktarı hesaplanacaktır. Hesaplarda hangi dönem ve varsayımların kullanıldığı gösterilecektir. Yetersiz geçmiş veya sıfır çıkış durumunda yanıltıcı sayısal tahmin verilmeyecektir.

Bu yaklaşım eğitilmiş makine öğrenmesi modeli değildir. Mevsimsellik, kampanya veya gelecekteki ani talep değişimleri modellenmeyecektir. Stok çıkışı, ayrı bir satış sistemi bulunmadığından otomatik olarak satış kabul edilmeyecektir. Öneriler otomatik sipariş oluşturmayacaktır.

## 6. Geliştirme yöntemi

Proje, öğretmenin A-F ana değerlendirme aşamalarıyla izlenecektir. A proje dosyası ve GitHub hazırlığı; B proje makalesi; C yol haritası, kesin teknoloji sürümleri ve AI kurallarıdır. Bu hazırlıklar numaralı geliştirme fazı sayılmayacaktır.

Yalnız D aşaması 15 geliştirme fazına ayrılacaktır. Her D fazı yeni bir AI sohbetinde başlatılacak; gerçek çıktı, doğrulama ve GitHub ilerlemesi kaydedilecektir. Başarılı Faz 1-14 sonunda sonraki fazın başlangıç promptu verilecek; kullanıcı aynı projede yeni sohbet açarak devam edecektir. D'nin 15. fazından sonra E üretim hazırlığı, E'den sonra F canlı yayın ve final teslim aşaması yürütülecektir. D'nin tamamlanması tek başına final tesliminin tamamlandığı anlamına gelmez.

Kullanıcının hedefi D'nin 15 fazını aynı derste sırayla çalıştırmaktır; süre erişim, kurulum ve hata giderme gereksinimlerine bağlıdır. Kodlama desteği için Codex, arayüz için Stitch, gerektiğinde ikinci inceleme için Claude Opus 5.5 önerilmektedir [K1-K4]. AI yardımı ve öğrenci doğrulaması gerçek kayıtlarla dokümante edilecektir.

## 7. Doğrulama planı

Ürün ekleme, giriş-çıkış, hareket arama ve rapor alma akışı test edilecektir. Özellikle yetersiz stok, eş zamanlı çıkış, tekrarlanan istek, hatalı giriş ve yetkisiz erişim durumları incelenecektir. Analiz sonuçları elle hesaplanabilir örneklerle karşılaştırılacaktır. D Faz 15 yerel bütünleşik kontrolü tamamlayacak; E aşamasında production build, F aşamasında canlı HTTPS demo kontrol edilecektir. Ayrıntılı senaryolar docs/TEST_PLANI.md dosyasındadır.

## 8. Beklenen kazanımlar ve sınırlılıklar

Beklenen kazanımlar; stok kayıtlarının tek yerde tutulması, işlemlerin izlenebilir olması ve kritik ürünlerin kolay fark edilmesidir. Bu kazanımlar proje hedefidir; henüz ölçülmüş başarı oranı veya süre tasarrufu sonucu değildir. Eğitim açısından gereksinim analizi, sürüm kontrolü, veri modeli, güvenli veri işlemleri, test ve canlıya dağıtım adımlarının öğrenilmesi amaçlanmaktadır.

Final sürümü bir eğitim demosudur. Gerçek işletme kullanımına geçmeden önce veri koruma, yedekleme, yetkilendirme, kapasite ve operasyon gereksinimleri ayrıca değerlendirilmelidir.

## Kaynaklar

K1-K10 numaralı resmî kaynakların bağlantıları ve doğrulama tarihi docs/KAYNAKLAR.md dosyasındadır. İş kuralları ve D altındaki 15 faz planı bu proje için hazırlanmış tasarım önerileridir.
