# StockMind - D aşamasında 15 geliştirme fazı

Kullanıcının son düzeltmesine göre numaralı fazlar yalnız D'nin altındadır. A/B/C hazırlık, E üretim hazırlığı, F canlı yayın ve teslim aşamasıdır. Kaynak PDF A-F yapısını gösterir; 15 sayısı kullanıcının açıklamasına dayanır.

## A-F ana aşamaları

| Aşama | İş | Faz sayımındaki yeri | Teknik durum |
|---|---|---|---|
| A | [Proje dosyası, künye ve GitHub](asamalar/A.md) | Hazırlık; faz değil | TAMAMLANDI |
| B | [Proje makalesi ve kapsam](asamalar/B.md) | Hazırlık; faz değil | TAMAMLANDI (belge); öğrenci anlatımı bekliyor |
| C | [Yol haritası, sürümler ve AI kuralları](asamalar/C.md) | Hazırlık; faz değil | TAMAMLANDI |
| D | Uygulamanın geliştirilmesi ve yerel doğrulaması | **Yalnız burada Faz 1-15** | DEVAM_EDIYOR; Faz 1–3 TAMAMLANDI |
| E | [Üretim ortamına hazırlık](asamalar/E.md) | D sonrasında; faz değil | PLANLANDI |
| F | [Canlı yayın ve final teslim](asamalar/F.md) | E sonrasında; faz değil | PLANLANDI |

## D'nin 15 fazı

| Faz | Konu | Resmî değerlendirme | Teknik durum |
|---|---|---|---|
| 1 | [Stitch tasarımı ve kullanıcı akışları](roadmap/faz-1.md) | D | TAMAMLANDI |
| 2 | [Yerelde çalışan uygulama iskeleti](roadmap/faz-2.md) | D | TAMAMLANDI |
| 3 | [Veritabanı modeli ve migration](roadmap/faz-3.md) | D | TAMAMLANDI — gerçek yerel PostgreSQL 17.12 |
| 4 | [Giriş ve erişim denetimi](roadmap/faz-4.md) | D | PLANLANDI |
| 5 | [Kategori yönetimi](roadmap/faz-5.md) | D | PLANLANDI |
| 6 | [Ürün yönetimi](roadmap/faz-6.md) | D | PLANLANDI |
| 7 | [Açılış stoğu ve stok girişi](roadmap/faz-7.md) | D | PLANLANDI |
| 8 | [Stok çıkışı ve eş zamanlılık](roadmap/faz-8.md) | D | PLANLANDI |
| 9 | [Hareket geçmişi ve gerekçeli düzeltme](roadmap/faz-9.md) | D | PLANLANDI |
| 10 | [Arama, filtreleme ve sayfalama](roadmap/faz-10.md) | D | PLANLANDI |
| 11 | [Kontrol paneli ve grafikler](roadmap/faz-11.md) | D | PLANLANDI |
| 12 | [Açıklanabilir stok önerileri](roadmap/faz-12.md) | D | PLANLANDI |
| 13 | [CSV raporu](roadmap/faz-13.md) | D | PLANLANDI |
| 14 | [Kullanılabilirlik ve performans iyileştirmeleri](roadmap/faz-14.md) | D | PLANLANDI |
| 15 | [Yerel bütünleşik test ve uç durum kontrolü](roadmap/faz-15.md) | D | PLANLANDI |

## Çalışma sırası

Güncel karar / sonuç (18 Aralık 2026): Önce yerel geliştirme, bulut daha sonra. Yerel PostgreSQL 17.12 üzerinde migration, 270 gerçek SQL assertion, geri alma, erişim reddi ve yeniden başlatma doğrulandı; Faz 3 yerel kapsamda TAMAMLANDI. Arayüzün 16 ekran/boyut kontrolü de geçti. [Yerel ortam](docs/LOCAL_GELISTIRME.md), [Faz 3 devir](docs/devir/faz-3.md). Sonraki iş yeni sohbette Faz 4; aşağıdaki ilk engel/erteleme kayıtları tarihseldir.

Önceki karar (18 Aralık 2026): Kullanıcı Supabase çalışmasını şimdilik erteledi. CLI giriş akışıyla Chrome ve kullanıcı terminali açıldı, fakat başarılı bağlantı doğrulanmadan giriş süreci kullanıcı talebiyle kapatıldı. Hazır Faz 3 dosyaları korunur; kullanıcı yeniden devam etmek istediğinde aynı faz sürdürülür. Faz 4 başlatılmaz. Aşağıdaki ilk hazırlık kayıtları bu karardan önceki durumu anlatır.

15 Aralık 2026 Faz 1 tamamlandı: A/B/C ön koşulları doğrulandı. İlk Stitch erişim engeli kullanıcı ZIP'iyle giderildi; 12 HTML, gerçek tasarım sistemi belgesi, altı temel ekran/akış, 19 PNG ve masaüstü/dar ekran incelemesi kaydedildi. [Devir](docs/devir/faz-1.md), [tasarım kayıtları](docs/tasarim/README.md). O kapanışta Faz 2–15 başlatılmamıştı.

18 Aralık 2026 Faz 2 tamamlandı: C ile aynı tam sürümler, yeni npm kilidi, temiz kurulum, Biome lint, TypeScript kontrolü ve Next build doğrulandı. Dört sayfa için 1440/768/390/320 px genişliklerde 16 açılış/taşma kontrolü; gezinme, klavye ve mobil menü kontrolleri geçti. [Faz 2 devir kaydı](docs/devir/faz-2.md). O kapanışta Faz 3–15 başlatılmamıştı.

18 Aralık 2026 Faz 3 başlatıldı, **BLOKE**: dört tablo, kısıt/indeks, RLS/REVOKE migration'ı, SQL ve anonim API kontrolleri hazırlandı. CLI `Access token not provided` hatası verdi; eklenti bağlı değil. Gerçek geliştirme projesine migration uygulanmadı, DB kısıt/RLS/HTTP kabulü yapılmadı. [Faz 3 devri](docs/devir/faz-3.md), [model](docs/VERITABANI_MODELI.md). Sonraki iş [aynı Faz 3'ün devamı](prompts/faz-3-devam.txt); Faz 4–15 başlatılmadı.

A, B ve C hazırlıkları tamamlanır. D'nin 15 fazı aynı proje içinde, sırayla ve her biri yeni AI sohbetinde yürütülür. Her fazın sonunda gerçek kontrol/devir kaydı yazılır. Başarılı Faz 1-14 sonunda sonraki fazın komutu; Faz 15 sonunda E komutu; E sonunda F komutu verilir. Final teslim özeti yalnız F sonunda verilir. Sonraki iş otomatik çalıştırılmaz.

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
| 4 | T01–T02: yönetici giriş/çıkış ve doğrudan yetkisiz isteklerin reddi |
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

E'de T22, F'de T23 uygulanır. Kodlama testlerinin durumu ve somut verileri [test planında](docs/TEST_PLANI.md) açıklanır; bu tablo testlerin çalıştırıldığını göstermez.

## Başlangıç ve engel kuralı

Hazırlıklar yapılmadıysa [A başlangıç promptu](prompts/asama-A-baslat.txt) ile başlanır. A/B/C gerçekten tamamlandıysa [D Faz 1](prompts/faz-1-baslat.txt) başlatılır. Teknik engelde sonraki işe geçiş yerine aynı faz/aşamanın devam komutu verilir. DURUM.md gerçek aktif aşama ile D faz numarasını ayrı tutar.
