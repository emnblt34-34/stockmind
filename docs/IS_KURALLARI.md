# StockMind iş kuralları - ilk sürüm

Bu kurallar proje için önerilen ürün sözleşmesidir. Değişiklik yapılırsa ilgili faz, test ve arayüz metinleri birlikte güncellenir.

## Kapsam ve erişim

- Tek işletme, tek depo, tek yetkili yönetici rolü.
- Yalnız sisteme önceden izin verilmiş oturum sahibi işlem yapar. Her kayıt olan kişi otomatik yönetici olmaz.
- Ürünler tek temel birim olarak adet ile izlenir. Miktar pozitif tamsayıdır.
- Para alanı kullanılacaksa kuruş tamsayısı veya veritabanı numeric türüyle ele alınır; yaklaşık ikili kayan noktayla para hesabı yapılmaz.
- İlk sürümde çalışan rolü, çoklu işletme/depo, birim dönüşümü ve otomatik satın alma yoktur.

## Ürün ve kategori

SKU benzersiz ürün kodudur. Baş/son boşluk ve harf büyüklüğü politikası tutarlıdır. Ürün adı boş olamaz. Minimum stok sıfır veya pozitif tamsayıdır. Tedarik/güvenlik günleri sıfır veya pozitif tamsayıdır.

Kategori yalnız ürünleri gruplamak içindir; basit bir liste/form yeterlidir. Hareketi olan ürün silinmez, arşivlenir. Arşivli ürüne yeni hareket yapılmaz. Açılış stoğu dahil miktar değişikliği ürün düzenleme ekranından doğrudan yapılmaz.

## Stok hareketleri

Türler: açılış, giriş, normal çıkış, gerekçeli düzeltme girişi, gerekçeli düzeltme çıkışı. Kaydedilen miktar her zaman pozitiftir; tür işareti belirler. Her hareket ürün, miktar, tür, tarih/saat, işlemi yapan kullanıcı ve gerekiyorsa açıklama içerir.

Bakiye = açılış ve tüm girişler - tüm çıkışlar. Açılış da izlenebilir bir hareket türüdür ve yalnız ürünün ilk hareketi olabilir (D7 kararı); hareketi olan ürüne açılış girilmez. Bakiye negatif olamaz.

Bakiye kontrolü, hareket ekleme ve bakiye güncelleme aynı atomik veritabanı işlemiyle yapılır. Eş zamanlı çıkışlar yanlış bakiyeye yol açmamalıdır. Bakiyeyi doğrudan değiştiren, hareket kaydını atlayan bir kullanıcı yolu bulunmamalıdır.

Her işlem isteğinin benzersiz kimliği vardır. Aynı kimlik ve aynı içerik tekrar gönderilirse yeni hareket yaratılmaz. Aynı kimlikle farklı içerik gönderilirse çakışma hatası verilir. Bunu yalnız butonu devre dışı bırakarak çözmüş sayma.

Geçmiş hareketler sessizce değiştirilmez/silinmez. Sayım farkları gerekçeli düzeltme hareketiyle kaydedilir. İade ve muhasebe süreçleri bu sürümün modülleri değildir. Satın alma siparişi D sonrası geliştirmeyle eklendi; kuralları aşağıdadır.

## D sonrası geliştirme kuralları (28 Aralık 2026)

Kullanıcının isteğiyle kapsam genişledi. Bakiye kuralı değişmedi: aşağıdaki bütün işlemler stoku aynı `record_stock_movement` işleviyle değiştirir.

- **Hızlı işlem:** Bir kayıtta en fazla 200 ürün bulunur ve aynı ürün bir kez yer alır. Ya bütün satırlar kaydedilir ya da hiçbiri.
- **Sayım:** Ekranda görülen stok ile sayılan miktarın farkı gerekçeli düzeltme olarak yazılır. Stok, sayım sürerken değiştiyse kayıt reddedilir ve yeni stok gösterilir.
- **Tedarikçi:** Adı benzersizdir. Ürünü veya siparişi olan tedarikçi silinemez.
- **Sipariş:** Taslak → Sipariş verildi → Teslim alındı. Taslak veya verilmiş sipariş iptal edilebilir. Yalnız taslak düzenlenir. Sipariş vermek stoku değiştirmez ve tedarikçiye mesaj göndermez; yalnız teslim alınan miktar stoka girer. Parça parça teslim alınabilir, sipariş edilenden fazlası alınamaz.
- **Para:** Alış ve satış fiyatı isteğe bağlıdır, kuruş tamsayısı olarak saklanır. Stok değeri “mevcut adet × alış fiyatı” göstergesidir; kâr veya muhasebe kaydı değildir. Fiyatı olmayan ürün değere katılmaz ve sayısı ayrıca yazılır.
- **Fatura (29 Aralık 2026):** Alış ve satış faturası kaydedilir. Fiyat KDV hariç yazılır; KDV (%0, %1, %10, %20) satır başına kuruşa yuvarlanır. “Stoğu da güncelle” seçiliyse fatura ve stok aynı işlemde yazılır; mal siparişten teslim alındıysa seçilmez, yoksa iki kez sayılır. Aynı firmanın aynı numaralı faturası ikinci kez girilemez. Fatura silinmez, iptal edilir; stok ters düzeltmeyle geri alınır. Bu bir iç kayıttır, resmî e-Fatura değildir.
- **Barkod:** İsteğe bağlı ve benzersizdir. Okuyucu klavye gibi yazdığı için ek donanım desteği gerekmez; kamera ile okuma yoktur.
- **İçe aktarma:** CSV önce denetlenir ve önizlenir. Hatalı satır varsa hiçbir ürün eklenmez. Başlangıç stoğu açılış hareketi olarak yazılır.
- **Örnek veri:** `Demo` komutu yapay ürün ve 44 günlük yapay geçmiş ekler. Her hareketin gerekçesinde “Örnek veri” yazar; gerçek satış değildir.

## Tarih ve raporlama

Zaman damgaları tutarlı biçimde saklanır; iş günü görünümü Europe/Istanbul üzerinden değerlendirilir. Aralıklar başlangıç dahil, bitiş hariç olarak tanımlanır. Ekranda ilk ve son gün seçilir ve ikisi de listeye girer; sorgudaki hariç sınır, son günden sonraki günün 00:00 anıdır (D10 kararı). Analizde bugün henüz tamamlanmamış olduğu için son 30 tamamlanmış gün kullanılır.

Ürün sayısı ile toplam ürün adedi farklı ölçütlerdir. Paneldeki toplam stok yalnız aktif ürünleri kapsar; arşivli üründe kalan stok ayrıca yazılır. Panel dönemi (son 7 veya 30 gün) bugünü de içerir ve yalnız normal giriş/çıkışı sayar (D11 kararı). Stok çıkışı satış gelirine eşit değildir. Stok değeri gösterilirse mevcut adet × tanımlı birim maliyet üzerinden basit gösterge olarak adlandırılır; muhasebe kârı sayılmaz.

CSV dışa aktarımı seçili filtrelerin tamamını kapsar; varsa satır sınırı kullanıcıya açıklanır. Türkçe karakterler, tırnaklar ve satır sonları doğru işlenir; formül çalıştırabilecek hücre içeriği güvenli hale getirilir.

D13 kararları: Rapor en fazla 50.000 satırdır; daha uzun sonuç kesilmez, reddedilir. Geçersiz filtre veya boş sonuç dosya üretmez. Dosya UTF-8 BOM ve noktalı virgül kullanır. `=`, `+`, `-`, `@`, sekme veya satır sonuyla başlayan metnin önüne kesme işareti konur; sayı sütunları sayı kalır. Hesaplanmayan analiz değeri boş hücredir.

## Açıklanabilir stok önerileri

1. Kritik stok: mevcut stok <= minimum stok. Arşivli ürün kritik sayılmaz (D10 kararı).
2. Gözlem süresi: son 30 tamamlanmış takvim günü. İşlemsiz günler de hesapta yer alır.
3. Günlük ortalama: bu dönemdeki normal çıkış toplamı / 30.
4. Yaklaşık stok yeterliliği: mevcut stok / günlük ortalama.
5. Hedef gün: tedarik süresi + güvenlik günü.
6. Önerilen sipariş: max(0, ceil(günlük ortalama × hedef gün - mevcut stok)).

Örnek: 30 günde 90 adet normal çıkış, mevcut stok 15, tedarik 7 gün, güvenlik 3 gün ise ortalama 3 adet/gün; yeterlilik yaklaşık 5 gün; sipariş önerisi 15 adettir.

İzlemenin ne zaman başladığı açık bir kayıtla tutulur; ilk çıkış tarihinden çıkarılmaz. 30 tamamlanmış günlük izleme geçmişi yoksa Yeterli veri yok gösterilir. Tam geçmiş var ama çıkış sıfırsa Bu dönemde çıkış yok gösterilir; sıfıra bölme veya sonsuz gün gösterimi yapılmaz. Kritik eşik uyarısı geçmiş olmasa da çalışır.

D12 kararları: Yalnız 00:00'dan gün sonuna kadar izlenen günler tamamlanmış sayılır; izlemenin gün içinde başladığı yarım gün sayılmaz. Miktar ile gün önce çarpılır, 30'a en son bölünür; sipariş yukarı, yeterlilik tam güne aşağı yuvarlanır. Arşivli ürün analize girmez. Minimum stok önerilen miktara eklenmez.

Normal çıkış dışındaki açılış, giriş ve sayım düzeltmeleri tüketim ortalamasına dahil edilmez. Sentetik geçmiş kullanılacaksa açıkça demo verisi diye etiketlenir; gerçek işletme ölçümü sayılmaz.

Öneri sabit tüketim varsayar; mevsimsellik, kampanya, rezervasyon, açık sipariş ve tedarik belirsizliğini modellemez. Eğitilmiş ML modeli, kesin talep tahmini veya otomatik satın alma değildir.
