# StockMind - D aşamasında 15 faz

Güncelleme: 8 Aralık 2026. Yalnız D, 15 geliştirme fazı içerir. A/B/C teknik hazırlıkları tamamlandı; gerçek GitHub gönderimleri devir kayıtlarında tutulur. Uygulama henüz geliştirilmedi ve uygulama testleri çalıştırılmadı. Güncel durum DURUM.md içindedir.

## 1. Ana yapı

| Aşama | İş | Numaralı faz mı? |
|---|---|---|
| A | Proje dosyası, künye, klasörler ve GitHub | Hayır |
| B | Proje makalesi, problem, hedef kullanıcı ve kapsam | Hayır |
| C | Yol haritası, kesin sürümler ve AI kuralları | Hayır |
| D | Uygulamayı geliştirme ve yerelde doğrulama | **Evet: Faz 1-15** |
| E | Production build, ortam ayarları ve dağıtım hazırlığı | Hayır |
| F | Canlı yayın, HTTPS, final belgeleri ve sunum | Hayır |

Kaynak PDF A-F yapısını gösterir; 15 sayısı son açıklamana göre D'nin altında düzenlendi. Kaynak kopya pakette docs/teslim/Final_Proje_Dosyasi_Sablonu.pdf yolundadır.

## 2. Ürün ve araç kararları

StockMind küçük işletme yöneticisinin ürünlerini, adet bazlı stok giriş-çıkışlarını ve analizlerini tarayıcıdan yönettiği web uygulamasıdır. İlk sürüm tek işletme, tek depo ve tek yöneticiyle sınırlıdır.

Kodlama ana aracı Codex; arayüz Stitch; gerektiğinde ikinci inceleyici Claude Opus 5.5. Teknoloji tercihi Next.js, React, TypeScript, Tailwind CSS, Supabase Auth/PostgreSQL; hedef yayın Vercel. C'de seçilen tam paket sürümleri ve gerçek PostgreSQL 17.12 doğrulaması docs/TEKNOLOJILER.md içindedir. Uygulama iskeleti D Faz 2'de, veri modeli D Faz 3'te kurulur. Gerekçeler ve kaynaklar docs/KAYNAKLAR.md içindedir.

Kategori/ürün, stok girişi-çıkışı, gerekçeli düzeltme, hareket geçmişi, filtre, panel, açıklanabilir stok önerileri ve CSV ilk kapsamdadır. Mobil uygulama, çoklu depo, muhasebe, barkod cihazı, çalışan rolleri ve eğitilmiş ML modeli eklenmez.

## 3. D'nin 15 fazı

| D fazı | İş |
|---|---|
| 1 | Stitch tasarımı ve kullanıcı akışları |
| 2 | Yerelde çalışan uygulama iskeleti |
| 3 | Veritabanı modeli ve migration |
| 4 | Yerel PostgreSQL bağlantısı ve yönetici girişi |
| 5 | Kategori yönetimi |
| 6 | Ürün yönetimi |
| 7 | Açılış stoğu ve stok girişi |
| 8 | Stok çıkışı ve eş zamanlılık |
| 9 | Hareket geçmişi ve gerekçeli düzeltme |
| 10 | Arama, filtreleme ve sayfalama |
| 11 | Kontrol paneli ve grafikler |
| 12 | Açıklanabilir stok önerileri |
| 13 | CSV raporu |
| 14 | Kullanılabilirlik ve performans iyileştirmeleri |
| 15 | Yerel bütünleşik test ve uç durum kontrolü |

Bu ayrım mevcut işleri küçük parçalara böler; yeni özellik kapsamı eklemez. Güvenlik ve stok kontrolleri ilgili fazda yapılır; hepsi 15. faza bırakılmaz.

D boyunca uygulama yerel Next.js ve PostgreSQL ile çalışır. Supabase hesabı veya anahtarı gerekmez. E aşamasında Supabase bağlantısı, Auth ve uzak veritabanı doğrulanır. F aşamasında canlı yayın yapılır.

## 4. Sohbetler arası çalışma

1. A/B/C hazır değilse prompts/asama-A-baslat.txt ile hazırlığa başla. A, B ve C'nin kendi başlangıç komutları vardır; bunlar geliştirme fazı sayılmaz.
2. A/B/C gerçekten hazır olduğunda yeni sohbette prompts/faz-1-baslat.txt içeriğini ver.
3. Asistan yalnız mevcut D fazını uygular, gerçek kontrolünü yapar ve devir kaydı bırakır.
4. D Faz 1-14 tamamlandığında sıradaki fazın komutunu verir; aynı projede yeni sohbet açıp komutu yapıştır.
5. D Faz 15 tamamlandığında E başlangıç komutunu verir. E ve F bu 15 fazın dışındadır.
6. E tamamlandığında F komutu verilir. Final özeti yalnız F sonunda gelir.

Engel varsa sonraki işe geçiş yerine aynı aşama/fazın devam komutu verilir. Yeni sohbet eski konuşmayı hatırlamak zorunda değildir: AGENTS.md, DURUM.md, mevcut görev ve önceki devir kaydı esas alınır.

D'nin 15 fazını aynı derste sırayla başlatma hedefin korunur. Ders süresi, bağlantı ve hata giderme ihtiyacı bilinmediği için bitiş süresi garanti edilmez.

## 5. Akıllı analiz örneği

Son 30 tamamlanmış günde 90 adet normal çıkış, mevcut stok 15 ise günlük ortalama 3 adet; yaklaşık yeterlilik 5 gündür. Tedarik 7 gün ve güvenlik 3 gün ise öneri max(0, ceil(3 × 10 - 15)) = 15 adettir.

Bu açıklanabilir bir proje kuralıdır, eğitilmiş model değildir. Yeterli geçmiş yoksa Yeterli veri yok; tam geçmişte sıfır çıkış varsa Bu dönemde çıkış yok gösterilir. İşlemsiz günler dahil, sayım düzeltmeleri hariçtir. Ayrıntılar docs/IS_KURALLARI.md içindedir.

## 6. Dosyaların görevleri

| Dosya/klasör | Görevi |
|---|---|
| README.md | Künye, gerçek bağlantılar ve kullanım |
| PROJE_MAKALESI.md | Problem, çözüm, hedef kullanıcı, kazanımlar |
| asamalar/A.md, B.md, C.md, E.md, F.md | Faz sayısına dahil olmayan ana işler |
| ROADMAP.md | A-F ana yapı ve D'nin 15 fazı |
| roadmap/faz-1.md ... faz-15.md | D'nin ayrı TODO ve kabul ölçütleri |
| prompts/faz-1-baslat.txt ... faz-15-baslat.txt | D için 15 ayrı yeni sohbet komutu |
| prompts/asama-A-baslat.txt vb. | Hazırlık/üretim/teslim komutları; faz değildir |
| AGENTS.md / CLAUDE.md | Ortak AI çalışma kuralları |
| DURUM.md | Aktif ana aşama ve aktif D fazını ayrı kaydeder |
| docs/devir/SABLON.md | Gerçek ilerleme ve devir kanıtı |
| docs/TEST_PLANI.md | Somut iş kuralı ve uç durum kontrolleri |
| prompts/STITCH_PROMPTU.md | D Faz 1 tasarım istemi |
| docs/teslim/Final_Proje_Dosyasi_Sablonu.pdf | Öğretmenin kaynak şablonu |

## 7. GitHub ve eksik bilgiler

Hesap: emnblt34-34. Gerçek depo: https://github.com/emnblt34-34/stockmind; görünürlük public. Kullanıcının 8 Aralık 2026 tarihli isteğiyle herkese açıldı ve oturumsuz erişim doğrulandı. Başlangıç belgeleri normal dosyalar olarak aktarıldı; gerçek commit/push kayıtları devir dosyalarında. Öğretmen depo bağlantısını doğrudan açabilir.

Öğrenci adı/numarası, ders adı/kodu, teslim tarihi ve F'de platform alt alan adının kabulü henüz doğrulanmadı. Danışman kaynak PDF'de Öğr. Gör. Celal DEMİR. Bu bilgiler tahmin edilmez. A/B/C taslaklarının hazırlanmış olması teknik tamamlanma veya öğretmen onayı anlamına gelmez.

## 8. Hazırlık için ilk komut

```text
StockMind projesinde yalnız A aşaması: Proje dosyası ve GitHub hazırlığı üzerinde çalış.
Bu iş numaralı bir geliştirme fazı değildir. Yalnız D aşaması Faz 1-15 içerir.

Önce AGENTS.md, DURUM.md ve asamalar/A.md dosyalarını oku. Başlangıç paketini ve gerçek GitHub erişimini kontrol et.
Hedef: Hazırlanan başlangıç belgelerini doğru GitHub deposuna yerleştirip proje künyesini doğrulamak.
Yalnız bu aşamanın kapsamını uygula; mevcut dosya/değişiklikleri koru. Bilinmeyen kimlik, bağlantı, test veya onay bilgisi üretme.

Kabul ölçütlerini uygun belge/bağlantı/komut kontrolüyle gerçekten doğrula. Sonucu docs/devir/asama-A.md dosyasına kaydet; DURUM.md, ROADMAP.md ve aşama dosyasının durum/TODO alanlarını güncelle. Gerçek commit/push sonucunu yaz. Öğretmen imzası veya onayını doldurma.

Başarıda prompts/asama-B-baslat.txt dosyasının TAM içeriğini kopyalanabilir kod bloğunda ver; sonraki işi kendiliğinden başlatma.
Engel varsa bu aşamanın devam promptunu ver ve somut engeli belirt.
```

## 9. A/B/C hazır olduğunda D'nin ilk komutu

```text
StockMind projesinde yalnız D aşamasının Faz 1: Stitch tasarımı ve kullanıcı akışları işini yürüt.

Önce AGENTS.md, DURUM.md ve roadmap/faz-1.md dosyalarını oku. DURUM.md içindeki A, B ve C hazırlıklarının teknik durumunu ve docs/devir/asama-C.md kaydını kontrol et. Hazırlık tamamlanmadıysa D'yi başlatma; somut eksikleri bildir.
İhtiyaç duyulan ek dosyaları seçerek oku; 15 fazın tamamını veya eski sohbetleri bağlama doldurma. Depoya erişimin yoksa varmış gibi davranma.

Hedef: Kodlama öncesinde gerekli ekranları ve ortak tasarım kurallarını seçmek.
Kısa planını açıkla ve yalnız bu fazı uygula. Mevcut kullanıcı değişikliklerini koru. Güvenlik, performans/hız, UX ve ön yüz kalitesi kurallarını izle. Temel kararları Türkçe açıkla.

Kabul ölçütlerini gerçekten doğrula. Çalıştırmadığın testi başarılı yazma; öğretmen onayı veya öğrenci cevabı üretme. docs/devir/faz-1.md kaydını, DURUM.md içindeki aktif aşama/D fazı alanlarını, bu fazın Teknik durum ve TODO alanlarını ve ROADMAP.md durumunu gerçek sonuçla güncelle. Gerçek Git kaydını belirt.

Kapanışta yapılanlar, değişen dosyalar, doğrulama, açık konu, Git kaydı ve bir anlama sorusu ver. Başarıda prompts/faz-2-baslat.txt dosyasının TAM içeriğini yeni sohbet için kod bloğunda ver ve dur.
Sonraki işi aynı sohbette çalıştırma. Engel varsa tamamlandı işaretlemek yerine aynı faz için gerçek hatayı içeren devam promptunu ver.
```

## 10. Kapanışta beklenenler

Gerçek teknik durum, yapılanlar, değişen dosyalar, çalıştırılan kontrol ve sonucu, açık engel, gerçek Git kaydı, kısa anlama sorusu ve sıradaki işin tam başlangıç komutu. Öğretmen imzası/onayı otomatik doldurulmaz.

D Faz 15'in bitmesi, uygulamanın yerel geliştirme kısmının bittiği anlamına gelir. Üretim hazırlığı E ve canlı teslim F ayrıca tamamlanacaktır.
