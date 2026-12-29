# D sonrası geliştirme 1: yeni özellikler, yeni görünüm, güvenlik denemesi

- Tarih: 28 Aralık 2026, Europe/Istanbul.
- Bu bir D fazı değildir; D'nin 15 fazı tamamlanmıştı. Kullanıcı uygulamanın kapsamlı geliştirilmesini, arayüzün değişmesini, test edilmesini ve açık aranmasını istedi.
- Kapsam: yalnız yerel. **E ve F başlamadı; proje veya final bitmiş değildir.**
- Danışman değerlendirmesi: **INCELENMEDI**; öğrenci cevabı bekleniyor.
- Araç/model: Claude Code (Claude Opus 5.6). Güvenlik için kodu ayrıca, yazan sohbeti görmeyen bir yardımcı ajan yalnız okuyarak inceledi. Bu, bağımsız bir uzmanın sızma testi değildir.

## Yenilikler

| Nerede | Ne yapar |
|---|---|
| Hızlı işlem | Barkod okutarak veya arayarak birden çok ürünün satışını ya da girişini tek seferde kaydeder |
| Stok sayımı | Sayılan miktarı yazınca farkı gerekçeli düzeltme olarak işler |
| Siparişler | Önerilerden taslak, sipariş verildi, parça parça teslim alma, gecikme uyarısı, yazdırma |
| Tedarikçiler | İletişim bilgisi ve ürünlerle bağlantı |
| Raporlar | Stok değeri, ABC sınıfları, hareketsiz ürünler; “Stok değeri” CSV'si |
| Ürünler | Fiyat, barkod, raf, tedarikçi; Excel/CSV'den toplu ekleme; ürün özeti ve stok grafiği |
| Kontrol paneli | Hızlı işlem düğmeleri, “Bugün ne yapmalısınız?”, boş kurulumda ilk üç adım |
| Ctrl+K araması | Ürünü, barkodu veya yapılacak işi bulur |
| Yardım, Ayarlar | “Ne yapmak istiyorsunuz?” listesi; işletme bilgisi, koyu tema, şifre değiştirme, diğer oturumları kapatma |

Kurallar [iş kurallarında](../IS_KURALLARI.md#d-sonrası-geliştirme-kuralları-28-aralık-2026), görünüm [tasarım kararlarında](../tasarim/TASARIM_KARARLARI.md). Yeni paket eklenmedi. İki yeni migration var: [business_tools](../../supabase/migrations/20261228050000_business_tools.sql), [order_revision_hardening](../../supabase/migrations/20261228060000_order_revision_hardening.sql).

## Testlerin ve incelemenin bulduğu, düzeltilen hatalar

| Sorun | Düzeltme |
|---|---|
| “Tedarikçiyi sil”e ilk basış onay sormadan siliyordu. | Onay düğmesi ayrı bir düğme oldu; test ilk basışta silinmediğini de kontrol eder. |
| Şifre değişince kullanıcı mesajı görmeden panele atılıyordu. | Ayarlar'da kalır ve “Şifreniz değişti” yazar. |
| Aynı sipariş taslağı iki sekmede açıkken eski sekme yenisini sessizce eziyordu. | Taslağın sürümü tutulur; eski sekmenin kaydı reddedilir. |
| “Siparişi verildi olarak kaydet” iki ayrı veritabanı işlemiydi. | Kayıt ve işaret tek işlemde yazılır. |
| Veritabanına doğrudan SQL yazabilen biri, geçici bir türle işlevlerin yetkisini ele geçirebilirdi. Uygulama üzerinden kullanılamıyordu. | Geçici nesne izni kaldırıldı, işlevlerin arama yolu sabitlendi. |
| Arama kutusunun etiketi ürün formunun alan adlarıyla karışıyordu. | Etiket “Ne arıyorsunuz?” oldu. |
| Analiz tablosunda durum etiketi 768 ve 1024 pikselde iki satıra bölünüyordu. | Sütunlar yeniden ölçülendi. |

## Güvenlik denemesi

Derlenmiş uygulamaya ve gerçek PostgreSQL'e, yalnız ayrı test ortamında saldırı denendi. Her saldırıdan sonra kayıtların özeti karşılaştırıldı ve değişmediği görüldü.

- **Girişsiz erişim:** 20 sayfa ve 6 veri adresi; oturumsuz, sahte, bozulmuş, süresi dolmuş, izinsiz ve çıkış yapılmış oturumla.
- **Doğrudan işlem çağırma:** 18 sunucu işleminin hepsi, bozuk içeriklerle.
- **Başka siteden istek ve çerçeve:** Yabancı kaynak reddedildi, uygulama başka sitede çerçeveye girmedi.
- **Sayı oyunları:** Eksi, ondalık, dev ve yinelenen satırlar; aynı kaydın 20 kez, 30 satışın aynı anda gönderilmesi.
- **Enjeksiyon:** SQL metinleri, saklanan HTML/JavaScript, CSV formülü.
- **Veritabanı:** Uygulama hesabıyla stok, hareket, sipariş ve yetki tablolarını doğrudan değiştirme denemeleri.
- **Şifre tahmini:** Beş denemeden sonra bir dakika bekletir.
- **Gizli dosyalar:** Ayar dosyaları, kaynak kod ve parolalar tarayıcıya gitmiyor. `npm audit`: çalışan paketlerde bilinen açık 0.

**Denenmeyenler:** HTTPS, yük altında çökertme, Supabase, canlı sunucu ve bağımsız uzman testi.

**Yayından önce E'de değişmesi gerekenler:** Oturum çerezi yalnız HTTPS'te gönderilmeli (`Secure`). Giriş deneme sınırı bugün herkes için ortaktır; canlıda gerçek ziyaretçi adresine göre ayrılmalıdır, yoksa bir yabancı yöneticinin girişini kilitleyebilir.

## Gerçek doğrulama

On iki paket son kodla tek koşuda çalıştı: **280 kontrol geçti**, 12 dakika 55 saniye. Ayrıca 236 birim testi, lint, typecheck, build ve `check:versions` geçti; paketler değişmedi.

| Paket | Kontrol |
|---|---|
| [Giriş](../dogrulama/gelistirme-1/giris-sonuclar.json) | 25 |
| [Kategori](../dogrulama/gelistirme-1/kategori-sonuclar.json) | 18 |
| [Ürün](../dogrulama/gelistirme-1/urun-sonuclar.json) | 24 |
| [Hareket](../dogrulama/gelistirme-1/hareket-sonuclar.json) | 55 |
| [Liste](../dogrulama/gelistirme-1/liste-sonuclar.json) | 19 |
| [Panel](../dogrulama/gelistirme-1/panel-sonuclar.json) | 18 |
| [Analiz](../dogrulama/gelistirme-1/analiz-sonuclar.json) | 20 |
| [Rapor](../dogrulama/gelistirme-1/rapor-sonuclar.json) | 20 |
| [Kullanılabilirlik](../dogrulama/gelistirme-1/kullanilabilirlik-sonuclar.json) | 16 |
| [**Yeni özellikler**](../dogrulama/gelistirme-1/yeni-ozellikler-sonuclar.json) | 24 |
| [**Güvenlik**](../dogrulama/gelistirme-1/guvenlik-sonuclar.json) | 24 |
| [Bütünleşik](../dogrulama/gelistirme-1/butunlesik-sonuclar.json) | 17 |

Sayfaların tamamı açık ve koyu temada, 320–1440 piksel arasında altı genişlikte taşma, karşıtlık, etiket ve dokunma alanı için ölçüldü; sorun kalmadı. İki eski kontrol yeni davranışa uyarlandı: biri artık yasak olan geçici tabloyu, diğeri satırdaki yeni ürün bağlantısını hesaba katıyor.

Görüntüler yapay veriyle alındı: [panel](../dogrulama/gelistirme-1/panel-acik-1440.png), [koyu tema](../dogrulama/gelistirme-1/panel-koyu-1440.png), [hızlı işlem](../dogrulama/gelistirme-1/hizli-acik-1440.png), [telefon](../dogrulama/gelistirme-1/panel-acik-390.png).

## Bilinen sınırlar

- Örnek veri yapaydır. Gerçek işletme verisi veya ölçümü değildir.
- Gerçek barkod okuyucu, telefon, ekran okuyucu ve Edge dışındaki tarayıcılar denenmedi.
- Sipariş tedarikçiye gönderilmez; kullanıcı yazdırır veya telefonla iletir.
- Biome'un `noDescendingSpecificity` kuralı kapatıldı: tema ve yazdırma stilleri bilerek sonra gelir.

## Anlama sorusu

Sipariş verildiğinde stok neden hemen artmaz? Hangi adımda, hangi kayıtla artar?

## Ek: siyah beyaz görünüm (29 Aralık 2026)

Kullanıcının isteğiyle yeşil ve diğer renkler kaldırıldı; arayüz siyah, beyaz ve gridir. Kırmızı yalnız kritik stok, hata, gecikme ve silme için kaldı. İş kuralı, veritabanı ve sayfa düzeni değişmedi. Yukarıdaki görüntüler ilk renkleri gösterir; güncel hâli: [panel](../dogrulama/gelistirme-1/siyah-beyaz-panel-acik.png), [koyu tema](../dogrulama/gelistirme-1/siyah-beyaz-panel-koyu.png).

Yeni özellikler, kullanılabilirlik ve panel paketleri yeniden çalıştı: 58 kontrol geçti; bütün sayfalar iki temada karşıtlık ve taşma için ölçüldü. Yalnız renk ve çizgi değiştiği için diğer dokuz paket yeniden çalıştırılmadı.

## Ek: fatura kaydı (29 Aralık 2026)

Faturalar sayfası eklendi: alış veya satış faturası, KDV hesabı, isteğe bağlı stok güncellemesi, yazdırma ve iptal. Resmî e-Fatura değildir. Migration: [invoices](../../supabase/migrations/20261229000000_invoices.sql). [Ekran görüntüsü](../dogrulama/gelistirme-1/fatura-yeni.png).

On iki paketin **281 kontrolü** aynı uygulama koduyla geçti, ancak tek koşuda değil. İlk koşuda dokuz paket (215 kontrol) geçti; yeni özellikler paketinde, yüklenen sayfaya erken bakan bir test satırı takıldı. O satır düzeltildi. İkinci deneme test tarayıcısının zaman aşımıyla durdu, üçüncüsünde kalan üç paket geçti: [yeni özellikler](../dogrulama/gelistirme-1/fatura-yeni-ozellikler-sonuclar.json) 25, [güvenlik](../dogrulama/gelistirme-1/fatura-guvenlik-sonuclar.json) 24, [bütünleşik](../dogrulama/gelistirme-1/fatura-butunlesik-sonuclar.json) 17. Ayrıca 244 birim testi, lint, typecheck ve build geçti.

Kullanıcı aynı gün `npm run dev` ile React'in yalnız geliştirme modunda bulunan bir uyarısını (“called use() to suspend…”) gördü. Uygulama kodu `use()` çağırmıyor. Günlük kullanım derlenmiş sürüme (`npm run start`) alındı.

## Ek: kullanım kılavuzu ve sıfırdan kurulum (29 Aralık 2026)

[Kılavuz](../teslim/StockMind_Kullanim_Kilavuzu.pdf) hazırlanırken proje GitHub'dan boş bir klasöre indirilip kuruldu. **Kurulum hata verdi:** 28 Aralık'taki güvenlik ayarı, değiştirdiği veritabanı işlevleri oluşmadan çalışıyordu. Mevcut kurulumlarda işlevler olduğu için testler bunu göstermemişti. Ayar migration'lardan sonraya alındı. Temiz kopyada veritabanı, hesap, örnek veri, derleme, giriş ve dört sayfa denendi. Hesap adımı ekrandan değil, aynı betiğe değer verilerek; deneme ayrı test portlarında yapıldı. Ardından giriş ve hareket paketleri geçti.

## Ek: admin / admin deneme girişi (29 Aralık 2026)

Kullanıcı, hocanın kolay denemesi için girişin admin / admin olmasını ve kılavuza yazılmasını istedi. `local-auth.ps1 -Action DemoLogin` bu hesabı hazırlar; etkin yönetici varsa kayıtlarını koruyup yalnız giriş bilgisini değiştirir ve oturumlarını kapatır. Bu, “parolayı depoya yazma” kuralının kullanıcı isteğiyle tek istisnasıdır: parola herkesçe bilinir ve gizli sayılmaz. Uygulama yalnız 127.0.0.1'den açıldığı için kabul edildi. **E'de internete açmadan önce kaldırılmalıdır.** Kendi şifresini isteyen `CreateAdmin` kullanır veya Ayarlar'dan değiştirir. Giriş, yeni özellikler ve güvenlik paketleri (75 kontrol) geçti.

## Git

Uygulama ve kanıt commit'i: `49a88b5fa31fdaf135b6626f226ce4a0764a0cc4`; main dalına gönderildi, uzak kimlik eşleşti.
