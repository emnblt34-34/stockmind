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

A/B/C teknik hazırlıkları ve D Faz 1–2 tamamlandı. Stitch tasarımına dayalı uygulama iskeleti yerelde açılıyor; dört sayfa, ortak gezinme, mobil menü ve boş durumlar mevcut. Lint, tip kontrolü, build ve sınırlı tarayıcı kontrolleri gerçek uygulamada çalıştırıldı. Ürün/stok işlemleri, oturum, veritabanı bağlantısı ve canlı yayın henüz uygulanmadı. Öğrencinin kendi anlatımı ve danışman değerlendirmesi bekliyor. Künye alanlarını kullanıcı dolduracak. Güncel durum: [DURUM.md](DURUM.md); kapsam ve kanıt: [Faz 2 devir kaydı](docs/devir/faz-2.md).

D Faz 3'ün [veri modeli/migration ve kontrol dosyaları](docs/VERITABANI_MODELI.md) hazırdır. Kullanıcı Supabase çalışmasını şimdilik erteledi; sunucuya migration uygulanmadı ve Faz 3 **BLOKE**. [Gerçek sonuç ve devam kaydı](docs/devir/faz-3.md). Kullanıcı yeniden istediğinde aynı faz sürdürülür.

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

18 Aralık 2026'da Windows PowerShell üzerinde Node **24.23.0 / npm 11.21.3** ile doğrulandı. Sistem varsayılanı 24.20.0 / 11.19.0 değiştirilmedi. Her yeni PowerShell oturumunda proje kökünden:

```powershell
. .\scripts\use-node.ps1
node --version
npm --version
npm ci
npm run dev
```

[use-node.ps1](scripts/use-node.ps1), resmî Node Windows x64 arşivini kullanıcıya ait `%LOCALAPPDATA%\StockMind\tools` dizinine indirir, C kaydındaki SHA-256 ile doğrular ve yalnız açık PowerShell oturumunun PATH değerini değiştirir. İlk indirme ağ erişimi gerektirir. `.nvmrc` tek başına etkin Node sürümünü değiştirmez.

Yerel adres: **http://127.0.0.1:3000**. Durdurma: `Ctrl+C`. `/`, `/urunler`, `/hareketler`, `/analiz` önizleme sayfalarıdır. Gösterilen `—` değerleri gerçek stok sayısı değildir.

İlk gerçek kilit `npm install --no-fund` ile bu fazda üretildi; temiz tekrar kurulum `npm ci --no-fund` ile geçti. Sonraki kurulumlarda `npm ci` kullanılır. Tüm 16 doğrudan paket C ile aynı tam sürümdedir; [gerçek sürüm karşılaştırması](docs/dogrulama/faz-2-surumler.json). `engines.node` Vercel kararıyla **24.x**, `packageManager` **npm@11.21.3**. Dağıtım yapılmadı.

Ayrı ayrı çalıştırılıp geçen kontroller:

```powershell
npm run lint
npm run typecheck
npm run build
npm run check:versions
```

`lint` Biome kod/biçim kontrolüdür; `typecheck` temiz kurulumda Next rota tiplerini üretir ve `tsc --noEmit` çalıştırır. Build bu kontrollerin yerine geçmez. `npm run format` uygulama kodunu ve yapılandırmasını düzenler; tarihsel Stitch HTML'leri lint/format kapsamına alınmaz. `next-env.d.ts`, `.next` ve `node_modules` üretilen yerel dosyalardır, Git'e eklenmez.

Geliştirme sunucusu açıkken, ikinci PowerShell oturumunda mevcut Edge ile gerçekten çalıştırılan kontrol:

```powershell
. .\scripts\use-node.ps1
$env:PLAYWRIGHT_CHANNEL = 'msedge'
npm run check:shell
```

Bu kontrol 16 sayfa/boyut birleşimini, gezinmeyi, Inter yüklemesini, klavye odağını, mobil menüyü ve 404 dönüşünü dener. Sonuç ve PNG'ler Git dışında `test-results/faz-2/` içine yazılır; bu fazın incelenmiş kanıtları [doğrulama dizininde](docs/dogrulama/faz-2/sonuclar.json) saklanır. İş kuralı, DB/RLS, oturum veya tam erişilebilirlik testi değildir. Vitest kurulu; henüz saf hesap/iş kuralı testi yok.

İskelet `.env.local` olmadan çalışır. [.env.example](.env.example) yalnız boş `NEXT_PUBLIC_SUPABASE_URL` ve `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` alanlarını içerir; bağlantı ilgili fazda kurulacak. Gerçek değerler yalnız Git dışında `.env.local` içine yazılır. Service-role/secret anahtarı `NEXT_PUBLIC_` değişkenlerine konmaz. Faz 2 Supabase'e istek göndermez.

Sayfa/rota kodları `src/app`, ortak çerçeve `src/components/layout`, temel görünüm bileşenleri `src/components/ui` içindedir. İş kuralları, veri erişimi ve analiz henüz uygulanmadı; sonraki fazlarda sayfa bileşenlerine gömülmeden ayrı modüllere eklenecek. Inter ve Source Code Pro `next/font` ile derleme sırasında alınır ve uygulama tarafından sunulur; tarayıcıda font/CDN isteği gözlenmedi. İlk derlemede font kaynağına ağ erişimi gerekebilir.

## Yapay zekâ kullanımı

Planlama ve kodlama desteği beyan edilir. Öğrenci, kodun davranışını kontrol eder ve temel kararları açıklayabilir. Ayrıntılar: [AI_KULLANIMI.md](docs/AI_KULLANIMI.md).
