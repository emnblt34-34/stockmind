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

A/B/C teknik hazırlıkları ve D'nin 15 fazı yerelde tamamlandı. Supabase geçişi (E) ve canlı yayın (F) başlamadı.

**D sonrası geliştirme (28 Aralık 2026):** barkodla hızlı işlem, stok sayımı, satın alma siparişi, tedarikçiler, stok değeri raporu, Excel/CSV'den toplu ürün ekleme, arama, yardım, ayarlar ve koyu temalı yeni görünüm eklendi; uygulamaya karşı güvenlik denemesi yapıldı. [Kayıt ve sonuçlar](docs/devir/gelistirme-1.md).

Kategori yönetimi ([D5 devir](docs/devir/faz-5.md)) ile ürün ekleme, düzenleme ve arşivleme ([D6 devir](docs/devir/faz-6.md)), açılış stoğu ve stok girişi ([D7 devir](docs/devir/faz-7.md)), stok çıkışı ([D8 devir](docs/devir/faz-8.md)), hareket geçmişi ve gerekçeli düzeltme ([D9 devir](docs/devir/faz-9.md)), arama, filtre ve sayfalama ([D10 devir](docs/devir/faz-10.md)), kontrol paneli ve grafikler ([D11 devir](docs/devir/faz-11.md)), açıklanabilir stok önerileri ([D12 devir](docs/devir/faz-12.md)), CSV raporu ([D13 devir](docs/devir/faz-13.md)) çalışıyor; ekranlar klavye, dar ekran ve hız için gözden geçirildi ([D14 devir](docs/devir/faz-14.md)); bütün akış, uygulama ve veritabanı yeniden başlatılarak denendi ([D15 devir](docs/devir/faz-15.md)). Yerel PostgreSQL 17.12 üzerinde D3'ün 270 SQL kontrolü; D4'te gerçek giriş/çıkış, süre sonu, oturum iptali ve RLS erişim kabulü (T01–T02) geçti. Kullanıcı kalıcı hesabını terminalden kendisi kuracak. [Yerel oturum rehberi](docs/D4_YEREL_OTURUM.md), [D4 devir](docs/devir/faz-4.md), [güncel durum](DURUM.md). Öğrenci anlatımı ve danışman değerlendirmesi bekliyor.

Kullanıcı önce yerelde çalışma kararı verdi; bulut bağlantısı sonraya bırakıldı. **Faz 3 yerel DB kapsamında TAMAMLANDI.** [Yerel uygulama ve veritabanını başlatma](docs/LOCAL_GELISTIRME.md), [veri modeli](docs/VERITABANI_MODELI.md), [gerçek Faz 3 sonuçları](docs/devir/faz-3.md). D boyunca Supabase hizmeti gerekmeden yerel geliştirme hedeflenir. [Faz 4](roadmap/faz-4.md) yerel giriş ve yetkiyi, [E](asamalar/E.md) Supabase Auth ve uzak veritabanı kontrollerini kapsar.

## Ürün kapsamı

Tek işletme, tek depo ve tek yetkili yönetici için Türkçe web uygulaması. Ürün/kategori kayıtları; adet bazlı stok giriş-çıkışları; hareket geçmişi; arama/filtre; CSV raporu; panel ve açıklanabilir stok önerileri; barkodla çoklu işlem; stok sayımı; tedarikçi ve satın alma siparişi takibi; stok değeri göstergesi; alış ve satış faturası kaydı (resmî e-Fatura değildir).

Çoklu işletme/depo, mobil uygulama, muhasebe, e-fatura, e-ticaret entegrasyonu, kamerayla barkod okuma ve eğitilmiş tahmin modeli ilk sürüme dahil değildir.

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

**[Kullanım kılavuzu (PDF)](docs/teslim/StockMind_Kullanim_Kilavuzu.pdf):** GitHub'dan indirip kurma, ekran görüntüleriyle kullanım ve örnek veriyle hızlı deneme.

18 Aralık 2026'da Windows PowerShell üzerinde Node **24.23.0 / npm 11.21.3** ile doğrulandı. Sistem varsayılanı 24.20.0 / 11.19.0 değiştirilmedi. Her yeni PowerShell oturumunda proje kökünden:

```powershell
. .\scripts\use-node.ps1
node --version
npm --version
npm ci
.\scripts\local-db.ps1 -Action Start
.\scripts\local-auth.ps1 -Action Setup
# Hızlı deneme: giriş admin / admin olur (yalnız yerel deneme için):
.\scripts\local-auth.ps1 -Action DemoLogin
# Veya kendi kalıcı hesabınız (parola terminalde gizli girilir):
# .\scripts\local-auth.ps1 -Action CreateAdmin
npm run dev
```

[use-node.ps1](scripts/use-node.ps1), resmî Node Windows x64 arşivini kullanıcıya ait `%LOCALAPPDATA%\StockMind\tools` dizinine indirir, C kaydındaki SHA-256 ile doğrular ve yalnız açık PowerShell oturumunun PATH değerini değiştirir. İlk indirme ağ erişimi gerektirir; internetin gerektiği diğer adımlar [yerel geliştirme rehberindedir](docs/LOCAL_GELISTIRME.md). `.nvmrc` tek başına etkin Node sürümünü değiştirmez.

Yerel adres: **http://127.0.0.1:3000/giris**. Durdurma: `Ctrl+C`. `/`, `/urunler`, `/hareketler`, `/analiz` izinli oturum gerektirir. Panel ve analiz gerçek kayıtları gösterir; sipariş önerisi için ürünün 30 tam gün izlenmiş olması gerekir. Üç listedeki “CSV indir”, uygulanan filtrenin bütün sonucunu indirir; dosya Türkçe bölge ayarlı Excel içindir. `00123` gibi kodları Excel sayıya çevirebilir; ayrıntı [D13 devrinde](docs/devir/faz-13.md).

İlk gerçek kilit D2'de üretildi. D4'te Better Auth 1.7.30, pg 8.23.1 ve @types/pg 8.23.1 eklendi; C'nin 16 sürümü değişmedi. 19 paketlik [gerçek karşılaştırma](docs/dogrulama/faz-4/surumler.json) ve sıkı `npm ci` tekrar kurulumu geçti. Sonraki kurulumlarda `npm ci` kullanılır. `engines.node` **24.x**, `packageManager` **npm@11.21.3**; dağıtım yapılmadı.

Ayrı ayrı çalıştırılıp geçen kontroller:

```powershell
npm run lint
npm run typecheck
npm test
npm run build
npm run check:versions
```

`lint` Biome kod/biçim kontrolüdür; `typecheck` temiz kurulumda Next rota tiplerini üretir ve `tsc --noEmit` çalıştırır. Build bu kontrollerin yerine geçmez. `npm run format` uygulama kodunu ve yapılandırmasını düzenler; tarihsel Stitch HTML'leri lint/format kapsamına alınmaz. `next-env.d.ts`, `.next` ve `node_modules` üretilen yerel dosyalardır, Git'e eklenmez.

Geliştirme sunucusu açıkken, **D2'de** mevcut Edge ile çalıştırılmış tarihsel iskelet kontrolü:

```powershell
. .\scripts\use-node.ps1
$env:PLAYWRIGHT_CHANNEL = 'msedge'
npm run check:shell
```

Bu kontrol 16 sayfa/boyut birleşimini, gezinmeyi, Inter yüklemesini, klavye odağını, mobil menüyü ve 404 dönüşünü dener. Sonuç ve PNG'ler Git dışında `test-results/faz-2/` içine yazılır; bu fazın incelenmiş kanıtları [doğrulama dizininde](docs/dogrulama/faz-2/sonuclar.json) saklanır. İş kuralı, DB/RLS, oturum veya tam erişilebilirlik testi değildir. `npm test` alan doğrulama, filtre, analiz hesap ve CSV kurallarını sınar; proje yolu büyük `C:\` ile açılmalıdır.

Güncel kabul testleri `./scripts/local-test.ps1` ile çalışır: uygulamayı derler, T01–T02, T24, ürün, stok hareketi, liste (T12), panel (T14), analiz (T16–T19, T26–T27), CSV raporu (T13), kullanılabilirlik (T21), yeni özellikler (T28–T34, T36), güvenlik (T35) ve uçtan uca akış (T20) kontrollerini ayrı test veritabanında (54330) ve 3100 portunda dener. Geliştirme verisine ve kalıcı hesaba bağlanmaz. [Kurulum, sırların depo dışında tutulması ve test sınırları](docs/D4_YEREL_OTURUM.md). Sunucu sırları ve DB parolaları `NEXT_PUBLIC_` değişkenlerine yazılmaz; Supabase hizmeti/anahtarı istenmez.

Sayfalar `src/app`, ortak çerçeve `src/components/layout`, temel bileşenler `src/components/ui` içindedir. D4 oturum/yetki `src/lib/auth`, veri erişimi `src/lib/db`, yerel sağlayıcı ayarları `src/lib/local` altında ayrıldı. Stok önerisi hesapları `src/lib/analysis`, CSV raporları `src/lib/reports` içindedir. Inter ve Source Code Pro `next/font` ile derlemede alınır ve uygulamadan sunulur; tarayıcıda harici font/CDN isteği gözlenmedi.

## Yapay zekâ kullanımı

Planlama ve kodlama desteği beyan edilir. Öğrenci, kodun davranışını kontrol eder ve temel kararları açıklayabilir. Ayrıntılar: [AI_KULLANIMI.md](docs/AI_KULLANIMI.md).
