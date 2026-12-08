# StockMind

## Proje künyesi

| Alan | Bilgi |
|---|---|
| Projenin adı | StockMind |
| Açıklayıcı başlık | Küçük ve Orta Ölçekli İşletmeler için Akıllı Stok Yönetimi ve Veri Analizi Sistemi |
| Projenin konusu ve amacı | Küçük ve orta ölçekli işletmelerin ürünlerini ve stok giriş-çıkışlarını tek bir web uygulamasında takip etmelerini, kritik stokları görmelerini ve geçmiş hareketlerden elde edilen açıklanabilir analizlerle stok kararlarını desteklemelerini sağlamak. |
| Kullanılan temel teknolojiler | Seçilen: Node 24.23.0, Next.js 16.5.1, React 19.3.1, TypeScript 6.0.3, Tailwind CSS 4.3.5; Supabase Auth/PostgreSQL 17.12, Vercel Node 24.x. [Tam sürümler ve doğrulama sınırları](docs/TEKNOLOJILER.md). |
| Canlı sunucu (demo) URL | Henüz oluşturulmadı. |
| GitHub kaynak kod linki | [emnblt34-34/stockmind](https://github.com/emnblt34-34/stockmind); herkese açık (public) depo. Oturum açmadan görüntülenebilir. |
| Öğrencinin adı soyadı | BİLGİ BEKLENİYOR |
| Öğrenci numarası / program | Numara: BİLGİ BEKLENİYOR / Yapay Zekâ Operatörlüğü; resmî program yazımı öğrenciyle doğrulanacak. |
| Dersin adı ve kodu | BİLGİ BEKLENİYOR; şablonun üst başlığı ders kodunun yerine geçmez. |
| Danışman öğretim elemanı | Öğr. Gör. Celal DEMİR |
| Teslim tarihi | BİLGİ BEKLENİYOR |
| Belge hazırlık tarihi | 7 Aralık 2026 |

Bu künye, finalde öğretmenin kapak şablonuyla aynı değerleri taşımalıdır. Öğrenci kimlik bilgileri ve imza herkese açık paylaşılmadan önce teslim yöntemi netleştirilecektir.

Kişisel ve ders künye alanlarını kullanıcı kendisi dolduracaktır. Eksik alanlar asistan tarafından tahmin edilmeyecek veya yeniden talep edilmeyecektir.

## Şu anki durum

A/B/C teknik hazırlıkları tamamlandı. C'nin 15 faz/prompt denetimi, tam paket kararları ve kalite kuralları hazır; Supabase geliştirme projesi ve PostgreSQL 17.12 kullanıcının yetkili panelindeki sorgu çıktısıyla doğrulandı. Gerçek Git kayıtları devir dosyalarındadır. Öğrencinin kendi anlatımı ve danışman değerlendirmesi bekliyor. Künye alanlarını kullanıcı dolduracak; öğretmen herkese açık depo bağlantısından dosyaları görüntüleyebilir. D geliştirmesi, uygulama kurulumu/testi ve canlı yayın henüz yapılmadı. Güncel durum: [DURUM.md](DURUM.md).

## Ürün kapsamı

Tek işletme, tek depo ve tek yetkili yönetici için Türkçe web uygulaması. Ürün/kategori kayıtları; adet bazlı stok giriş-çıkışları; hareket geçmişi; arama/filtre; CSV raporu; temel panel ve açıklanabilir stok önerileri.

Çoklu işletme/depo, mobil uygulama, muhasebe, e-fatura, e-ticaret entegrasyonu, barkod donanımı ve eğitilmiş tahmin modeli ilk sürüme dahil değildir.

## Çalışma biçimi

A/B/C hazırlık, E üretim hazırlığı ve F canlı teslim aşamasıdır; bunlar numaralı faz değildir. Yalnız D altında 15 faz vardır; her biri aynı proje içinde yeni AI sohbetinde sırayla yürütülür. Faz 1-14 sonunda sonraki fazın komutu; Faz 15 sonunda E, E sonunda F komutu verilir. Bir derste tamamlanma garantisi verilmez; erişim, kurulum ve hata giderme süreleri belirleyicidir.

- [Başlangıç rehberi](00_BASLA.md)
- [Proje makalesi](PROJE_MAKALESI.md)
- [D aşamasındaki 15 faz](ROADMAP.md)
- [AI çalışma kuralları](AGENTS.md)
- [Teknoloji ve sürüm kararları](docs/TEKNOLOJILER.md)
- [Öğretmen kriterleri](docs/HOCA_KRITERLERI.md)
- [Kaynak kapak ve kontrol şablonu](docs/teslim/Final_Proje_Dosyasi_Sablonu.pdf)
- [Stitch promptu](prompts/STITCH_PROMPTU.md)
- Hazırlığa başlamak için: [A başlangıç promptu](prompts/asama-A-baslat.txt)
- A/B/C hazırsa: [D Faz 1 başlangıç promptu](prompts/faz-1-baslat.txt)
- Ayrı ana aşamalar: [A](asamalar/A.md), [B](asamalar/B.md), [C](asamalar/C.md), [E](asamalar/E.md), [F](asamalar/F.md)

## Kurulum ve doğrulama

Uygulama iskeleti D'nin 2. fazında oluşturulacağı için henüz çalıştırılabilir kurulum veya test komutu yoktur. O fazda gerçekten denenmiş komutlar, ortam değişkeni adları ve kilit dosyası buraya eklenecektir.

C'de bağımlılıklar depo dışındaki geçici dizinde Node 24.23.0 / npm 11.21.3 ile çözümlendi; npm audit 0 bilinen açık bildirdi. Bu kontrol uygulama kurulumu değildir. [.nvmrc](.nvmrc) hedef sürümü, [.npmrc](.npmrc) tam sürüm/engine politikasını kaydeder. Makinenin varsayılan Node/npm sürümü henüz 24.20.0 / 11.19.0; D Faz 2'de hedef sürüm etkinleştirilecektir.

## Yapay zekâ kullanımı

Planlama ve kodlama desteği beyan edilir. Öğrenci, kodun davranışını kontrol eder ve temel kararları açıklayabilir. Ayrıntılar: [AI_KULLANIMI.md](docs/AI_KULLANIMI.md).
