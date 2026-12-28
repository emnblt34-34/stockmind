# StockMind - D aşamasında 15 geliştirme fazı

Kullanıcının son düzeltmesine göre numaralı fazlar yalnız D'nin altındadır. A/B/C hazırlık, E üretim hazırlığı, F canlı yayın ve teslim aşamasıdır. Kaynak PDF A-F yapısını gösterir; 15 sayısı kullanıcının açıklamasına dayanır.

## A-F ana aşamaları

| Aşama | İş | Faz sayımındaki yeri | Teknik durum |
|---|---|---|---|
| A | [Proje dosyası, künye ve GitHub](asamalar/A.md) | Hazırlık; faz değil | TAMAMLANDI |
| B | [Proje makalesi ve kapsam](asamalar/B.md) | Hazırlık; faz değil | TAMAMLANDI (belge); öğrenci anlatımı bekliyor |
| C | [Yol haritası, sürümler ve AI kuralları](asamalar/C.md) | Hazırlık; faz değil | TAMAMLANDI |
| D | Uygulamanın geliştirilmesi ve yerel doğrulaması | **Yalnız burada Faz 1-15** | TAMAMLANDI (yerel kapsam); danışman değerlendirmesi bekliyor |
| E | [Üretim ortamına hazırlık](asamalar/E.md) | D sonrasında; faz değil | PLANLANDI |
| F | [Canlı yayın ve final teslim](asamalar/F.md) | E sonrasında; faz değil | PLANLANDI |

## D'nin 15 fazı

| Faz | Konu | Resmî değerlendirme | Teknik durum |
|---|---|---|---|
| 1 | [Stitch tasarımı ve kullanıcı akışları](roadmap/faz-1.md) | D | TAMAMLANDI |
| 2 | [Yerelde çalışan uygulama iskeleti](roadmap/faz-2.md) | D | TAMAMLANDI |
| 3 | [Veritabanı modeli ve migration](roadmap/faz-3.md) | D | TAMAMLANDI — gerçek yerel PostgreSQL 17.12 |
| 4 | [Yerel PostgreSQL bağlantısı ve yönetici girişi](roadmap/faz-4.md) | D | TAMAMLANDI — yerel T01–T02 |
| 5 | [Kategori yönetimi](roadmap/faz-5.md) | D | TAMAMLANDI — yerel T24 |
| 6 | [Ürün yönetimi](roadmap/faz-6.md) | D | TAMAMLANDI — yerel T03 ve ürün T04 |
| 7 | [Açılış stoğu ve stok girişi](roadmap/faz-7.md) | D | TAMAMLANDI — yerel T08–T11 (açılış ve giriş) |
| 8 | [Stok çıkışı ve eş zamanlılık](roadmap/faz-8.md) | D | TAMAMLANDI — yerel T05–T07 ve T08–T11 (çıkış) |
| 9 | [Hareket geçmişi ve gerekçeli düzeltme](roadmap/faz-9.md) | D | TAMAMLANDI — yerel T25 ve T08–T11 (düzeltme) |
| 10 | [Arama, filtreleme ve sayfalama](roadmap/faz-10.md) | D | TAMAMLANDI — yerel T12 |
| 11 | [Kontrol paneli ve grafikler](roadmap/faz-11.md) | D | TAMAMLANDI — yerel T14 ve T15 (panel) |
| 12 | [Açıklanabilir stok önerileri](roadmap/faz-12.md) | D | TAMAMLANDI — yerel T16–T19, T26–T27 ve T15 (analiz) |
| 13 | [CSV raporu](roadmap/faz-13.md) | D | TAMAMLANDI — yerel T13 |
| 14 | [Kullanılabilirlik ve performans iyileştirmeleri](roadmap/faz-14.md) | D | TAMAMLANDI — yerel T21 |
| 15 | [Yerel bütünleşik test ve uç durum kontrolü](roadmap/faz-15.md) | D | TAMAMLANDI — yerel T20 |

## Çalışma sırası

**18 Aralık 2026 kararı** — D boyunca Next.js ve PostgreSQL kullanıcının bilgisayarında çalışacak. Supabase hesabı, anahtarı, CLI oturumu veya yerel Supabase hizmeti gerekmeyecek.

- **Faz 4** — [Yerel DB](docs/LOCAL_GELISTIRME.md) ile uygulamayı bağla. Tek yöneticinin gerçek oturumunu ve erişim sınırlarını doğrula. [Faz 4 komutu](prompts/faz-4-baslat.txt) ile mevcut taslaktan devam et.
- **Faz 5–14** — Ürün, stok, analiz ve raporlama işlerini aynı yerel bağlantı ve yetki kontrolleriyle geliştir. Her fazda kendi testlerini ve devir kaydını tamamla.
- **Faz 15** — Uygulamayı ve veritabanını yeniden başlatıp tüm akışı Supabase olmadan doğrula. Geçişte sınanacak farkları E'ye devret.
- **E** — Supabase Auth ve uzak PostgreSQL bağlantısını kur. Migration, erişim ve stok kontrollerini gerçek hedefte tekrar yap. **F** aşamasında canlı yayını ve teslimi tamamla.

### Tamamlanan çalışmalar

15 Aralık 2026 Faz 1 tamamlandı: A/B/C ön koşulları doğrulandı. İlk Stitch erişim engeli kullanıcı ZIP'iyle giderildi; 12 HTML, gerçek tasarım sistemi belgesi, altı temel ekran/akış, 19 PNG ve masaüstü/dar ekran incelemesi kaydedildi. [Devir](docs/devir/faz-1.md), [tasarım kayıtları](docs/tasarim/README.md). O kapanışta Faz 2–15 başlatılmamıştı.

18 Aralık 2026 Faz 2 tamamlandı: C ile aynı tam sürümler, yeni npm kilidi, temiz kurulum, Biome lint, TypeScript kontrolü ve Next build doğrulandı. Dört sayfa için 1440/768/390/320 px genişliklerde 16 açılış/taşma kontrolü; gezinme, klavye ve mobil menü kontrolleri geçti. [Faz 2 devir kaydı](docs/devir/faz-2.md). O kapanışta Faz 3–15 başlatılmamıştı.

18 Aralık 2026 Faz 3 yerelde tamamlandı. İlk uzak bağlantı denemesi ertelendi. PostgreSQL 17.12 üzerinde migration, 270 SQL kontrolü, erişim reddi, geri alma ve yeniden başlatma doğrulandı. [Faz 3 devri](docs/devir/faz-3.md), [model](docs/VERITABANI_MODELI.md).

25 Aralık 2026 Faz 5 yerelde tamamlandı. Kategori ekleme, düzenleme ve korumalı silme; ayrı test ortamı. T24 için 18, T01–T02 tekrarı için 25 kontrol geçti. [Faz 5 devri](docs/devir/faz-5.md).

28 Aralık 2026 Faz 6 yerelde tamamlandı. Ürün listeleme, ekleme, düzenleme ve arşivleme; stok formdan değiştirilemez. Ürün için 24, T24 tekrarı için 18, T01–T02 tekrarı için 25 kontrol geçti. [Faz 6 devri](docs/devir/faz-6.md).

28 Aralık 2026 Faz 7 yerelde tamamlandı. Açılış stoğu ve stok girişi; hareket ile bakiye tek veritabanı işleminde yazılır. Hareket için 28, önceki fazların tekrarı için 67 kontrol geçti. [Faz 7 devri](docs/devir/faz-7.md).

28 Aralık 2026 Faz 8 yerelde tamamlandı. Stok çıkışı aynı atomik işleve eklendi; eş zamanlı iki çıkışta stok eksiye düşmedi. Hareket için 42, önceki fazların tekrarı için 67 kontrol geçti. [Faz 8 devri](docs/devir/faz-8.md).

28 Aralık 2026 Faz 9 yerelde tamamlandı. Hareket geçmişi ve gerekçeli düzeltme; eski kayıtlar değişmez, fark yeni hareketle kapanır. Hareket için 55, önceki fazların tekrarı için 67 kontrol geçti. [Faz 9 devri](docs/devir/faz-9.md).

28 Aralık 2026 Faz 10 yerelde tamamlandı. Ürün araması, ürün ve hareket filtreleri, 25 kayıtlık kararlı sayfalar; gün sınırları Türkiye saatiyle. Listeler için 19, önceki fazların tekrarı için 122 kontrol geçti. [Faz 10 devri](docs/devir/faz-10.md).

28 Aralık 2026 Faz 11 yerelde tamamlandı. Kontrol paneli: özet kartları, 7/30 günlük giriş-çıkış grafiği, en çok çıkış yapılan ürünler ve son hareketler; hepsi gerçek kayıtlardan. Panel için 18, önceki fazların tekrarı için 141 kontrol geçti. [Faz 11 devri](docs/devir/faz-11.md).

28 Aralık 2026 Faz 12 yerelde tamamlandı. Analiz sayfası: son 30 tamamlanmış günün çıkış ortalaması, yaklaşık yeterlilik ve gerekçeli sipariş önerisi; veri yetersizse sayı gösterilmez. Analiz için 20, önceki fazların tekrarı için 159 kontrol geçti. [Faz 12 devri](docs/devir/faz-12.md).

28 Aralık 2026 Faz 13 yerelde tamamlandı. Ürün, hareket ve analiz listeleri, uygulanan filtrenin bütün sonucuyla CSV olarak iner; 50.000 satırı aşan sonuç kesilmez, reddedilir. Rapor için 20, önceki fazların tekrarı için 179 kontrol geçti. [Faz 13 devri](docs/devir/faz-13.md).

28 Aralık 2026 Faz 14 yerelde tamamlandı. Bütün ekranlar beş genişlikte incelendi; hata ekranı, kontrast, dar ekran ve klavye sorunları düzeltildi, 5.000 ürünlük hareket sayfası hızlandırıldı. T21 için 16, önceki fazların tekrarı için 199 kontrol geçti. [Faz 14 devri](docs/devir/faz-14.md).

28 Aralık 2026 Faz 15 yerelde tamamlandı. Bütün akış, ortasında uygulama ve PostgreSQL yeniden başlatılarak denendi (T20). Kesinti sırasında çift kayda yol açabilecek bir hata düzeltildi. Yeni bütünleşik paket 17, bütün paketler birlikte 232 kontrolden geçti. T22 (E) ve T23 (F) yapılmadı. [Faz 15 devri](docs/devir/faz-15.md).

### Fazlar arası geçiş

A, B ve C hazırlıkları tamamlanır. D'nin 15 fazı aynı proje içinde, sırayla ve her biri yeni AI sohbetinde yürütülür. Kullanıcının isteğiyle Faz 11–15 tek ana sohbetten başlatılan ayrı yardımcı ajanlarla yürütüldü. Her fazın sonunda gerçek kontrol/devir kaydı yazılır. Başarılı Faz 1-14 sonunda sonraki fazın komutu; Faz 15 sonunda E komutu; E sonunda F komutu verilir. Final teslim özeti yalnız F sonunda verilir. Sonraki iş otomatik çalıştırılmaz.

15 fazı aynı derste sırayla başlatma hedefi vardır; süre veya bitiş garantisi verilmez. A/B/C/E/F bu 15 faza ek numara olarak sayılmaz. Yapılmamış geliştirme veya onay tamamlandı gösterilmez.

## Dört kalite önceliği

1. Güvenlik: sırlar korunur; oturum/yetki sunucu ve DB'de denetlenir; stok değişikliği atomik ve izlenebilirdir.
2. Performans ve hız: küçük kapsam, sayfalama, gerekli indeks ve az bağımlılık; bağlama yalnız gerekli dosyalar alınır.
3. Kullanıcı deneyimi: anlaşılır Türkçe akış, boş/yükleniyor/hata durumları, klavye ve dar ekran kullanımı.
4. Ön yüz tasarımı: Stitch'te seçilen tipografi, aralık, tablo ve buton sistemi tutarlı uygulanır.

Ayrıntılar: [Kalite ilkeleri](docs/KALITE_ILKELERI.md). Güvenlik ve temel iş kuralı kontrolleri ilgili fazda yapılır; hepsi 15. faza ertelenmez.

## C kararları ve doğrulama dağılımı

8 Aralık 2026'da 15 faz dosyası ve 15 başlangıç promptunun varlığı, sırası, TODO/kabul/kalite başlıkları ve sonraki prompt bağlantıları denetlendi. C kapanışında bütün D fazları PLANLANDI idi; güncel teknik durum yukarıdaki tablodadır. Kesin paketler [teknoloji kararında](docs/TEKNOLOJILER.md), geçici uyumluluk sonucu [C sürüm kaydında](docs/dogrulama/asama-C-surumler.json), kullanıcı panelinden doğrulanan proje ve PostgreSQL 17.12 sonucu [Supabase hazırlığındadır](docs/SUPABASE_HAZIRLIK.md).

| D fazı | Gerçek iş sırasında aranacak kanıt |
|---|---|
| 1 | Altı ekran/akış, masaüstü/dar ekran, ortak tasarım ve gerçek Stitch çıktıları |
| 2 | Tam sürüm/gerçek kilit, Biome lint, TypeScript typecheck, Next build ve yerel açılış |
| 3 | Doğru yerel geliştirme DB'si; migration, kısıt ve DB rol/bağlantı reddi. Bulut proje/HTTP doğrulaması geçişte ayrıca. |
| 4 | T01–T02: yerel PostgreSQL bağlantısı, yönetici giriş/çıkış ve doğrudan yetkisiz isteklerin reddi |
| 5 | T24: kategori doğrulaması ve ürün ilişkisini koruyan silme |
| 6 | T03–T04 ve arşivleme/geçmiş koruma |
| 7 | T08–T11, atomik giriş ve hata halinde geri alma |
| 8 | T05–T11; özellikle gerçek eş zamanlı iki çıkış |
| 9 | T25, gerekçeli düzeltme, negatif stok ve tekrar gönderim kontrolü |
| 10 | T12: filtre, kararlı sayfalama ve tarih sınırları |
| 11 | T14–T15: panel sayıları/grafik ve kritik eşik |
| 12 | T16–T19, T26–T27: formüller, kısa geçmiş, sıfır çıkış, tarih ve düzeltme ayrımı |
| 13 | T13: tüm filtre sonucu, Türkçe/kaçış, formül güvenliği ve erişim |
| 14 | T21: klavye/dar ekran, durum ekranları ve ölçülen performans |
| 15 | T20–T21 ve ilgili kritik kontrollerin birlikte çalışması; gerçek devir kayıtları |

E'de T22 ile birlikte T01–T02 ve kritik stok testleri uzak geliştirme ortamında tekrarlanır. F'de T23 uygulanır. Kodlama testlerinin durumu ve somut verileri [test planında](docs/TEST_PLANI.md) açıklanır; bu tablo testlerin çalıştırıldığını göstermez.

## Başlangıç ve engel kuralı

[DURUM.md](DURUM.md) aktif aşamayı ve fazı gösterir. Önceki devir kaydını doğrula. Teknik engelde aynı fazın veya aşamanın devam komutunu ver.
