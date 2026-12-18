# Teknolojiler ve kesin sürüm kararı

Doğrulama tarihi: **8 Aralık 2026**. Paket kararları ve geçici uyumluluk kontrolü hazır; Supabase geliştirme projesi ve PostgreSQL 17.12 kullanıcının yetkili panelindeki sorgu sonucuyla doğrulandı. C'nin son durumu [DURUM.md](../DURUM.md) içindedir.

## Seçilen yaklaşım

Kullanıcı 7 Aralık 2026'da öğretmenin dil/framework zorunluluğu olmadığını bildirdi. Başlangıç tercihi: **Next.js + React + TypeScript + Tailwind CSS + Supabase Auth/PostgreSQL + Vercel**. Tek web uygulaması deposu; bağımsız Express/FastAPI projesi yok.

Bu seçim bir mühendislik önerisidir. Web uygulaması; arayüz, veri modeli ve yetkilendirme öğrenmeyi yine gerektirir. İlk sürümde ORM, Redis, mikroservis, ücretli LLM API ve mobil istemci eklenmez.

## Yerel geliştirme ve bulut geçişi

D Faz 4–15 boyunca Next.js ve yerel PostgreSQL kullanılır. D4 yerel oturumu Better Auth ve pg ile uygulandı. C'nin sürüm kanıtı ve 16 paket sürümü korundu; Supabase bağlantısı ve Auth geçişi E aşamasındadır.

### D4 ek paketleri — 18 Aralık 2026

| Paket | Tam sürüm | Gerekçe / uyumluluk |
|---|---|---|
| better-auth | **1.7.30** | Bakımı sürdürülen parola doğrulaması, DB oturumu ve deneme sınırı; Next 16 / React 19 / pg 8 peer aralıkları mevcut sürümlerle uyumlu. |
| pg | **8.23.1** | Sunucu PostgreSQL sürücüsü; aynı havuz bağlantısında atomik işlem ve SET LOCAL; Node >=16 şartı Node 24 ile sağlanır. |
| @types/pg | **8.23.1** | Sürücünün TypeScript tipleri; geliştirme bağımlılığı. |

Tam sürümler `npm view` ile npm kayıtlarından okundu ve `npm install --save-exact` ile gerçek kilide eklendi. `npm ci --strict-peer-deps --engine-strict --no-fund` tekrar kurulumu ve audit (0 bilinen açık) geçti; force/legacy-peer-deps kullanılmadı. 19 doğrudan paket manifest/kilit/kurulu sürüm karşılaştırması, ayrı lint/typecheck/build başarılı. Bu audit sonucu güvenlik garantisi değildir. [Ek sürüm kararı](dogrulama/faz-4-paketler.json), [gerçek sürüm kanıtı](dogrulama/faz-4/surumler.json), [oturum mimarisi](D4_YEREL_OTURUM.md).

Kaynaklar: [better-auth npm](https://registry.npmjs.org/better-auth/1.7.30), [pg npm](https://registry.npmjs.org/pg/8.23.1), [tipler npm](https://registry.npmjs.org/@types/pg/8.23.1), [Better Auth PostgreSQL](https://better-auth.com/docs/adapters/postgresql). C'nin aşağıdaki tablosu tarihsel temel sürüm kararıdır; D4 ekleri bu ayrı kayıtta tutulur.

## Çalışma ortamı

18 Aralık 2026 yerel geliştirme kararı: Kullanıcı bulut sunucusunu sonraya bıraktı. Aynı **PostgreSQL 17.12 / 170012**, EDB Windows ZIP paket revizyonu 4 ile kullanıcı klasöründe çalıştırıldı; global kurulum/Windows servisi eklenmedi. Resmî SHA-256 doğrulandı. Port 54329/loopback, UTF-8 ve ICU tr-TR. Uygulamanın 16 npm paketi değişmedi. [Yerel ortam](LOCAL_GELISTIRME.md), [gerçek DB kanıtı](dogrulama/faz-3/local-database.json). Supabase Auth/HTTP hizmeti bu yerel DB kurulumuna dahil değildir.

| Bileşen | Gözlenen / seçilen değer | Karar ve kanıt |
|---|---|---|
| Başlangıçtaki yerel Node / npm | 24.20.0 / 11.19.0 | Komutlarla gözlendi; sistem geneli değiştirilmedi. |
| Seçilen geliştirme Node / npm | **24.23.0 / 11.21.3** | Resmî Node dağıtımından geçici taşınabilir Windows paketi indirildi; SHA-256 doğrulandı ve iki sürüm çalıştırılarak gözlendi. |
| Hedef Vercel Node | **24.x** | D Faz 2'de engines.node 24.x yapıldı. E'de Vercel ayarı doğrulanacak; platform küçük/yama sürümlerini yönetir. |
| Paket yöneticisi | **npm 11.21.3** | D Faz 2'de packageManager npm@11.21.3 ve tek gerçek package-lock.json oluşturuldu. |
| Supabase CLI | **3.5.0** | npx ile tam sürüm seçilerek yardım ve giriş komutları çalıştırıldı; aynı sürümle proje/migration işlemleri yapılacak. |

Node 24 LTS ve Vercel 24.x desteği resmî belgelerde doğrulandı. Önceki Node 26 adayı yerine, yerel ortamla aynı ana sürümdeki güncel Node 24 yaması seçildi. [Node sürümleri](https://nodejs.org/en/about/previous-releases), [Node dağıtım kaydı](https://nodejs.org/dist/index.json), [Vercel Node desteği](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions).

[.nvmrc](../.nvmrc) hedef sürümü kaydeder; Windows'ta otomatik kurulum yaptığı varsayılmaz. D Faz 2'de etkin Node/npm bu tabloyla karşılaştırılır. Geçici doğrulama aracının çalışması sistemde kalıcı kurulum yapıldığı anlamına gelmez.

## Uygulama ve geliştirme paketleri

Tüm satırlar 8 Aralık 2026'da doğrulanan tam kararlı sürümlerdir; latest, ^, ~, canary veya beta seçimi kullanılmaz. C'de kurulum için seçilen bu 16 sürüm, D Faz 2'de gerçek uygulamaya kuruldu. Kaynaklar yayımlayan ekibin npm kayıtlarıdır.

| Paket | Tam sürüm | Kullanım / gerekçe | Kaynak |
|---|---|---|---|
| next | 16.5.1 | App Router; desteklenen 16.x ailesi | [Kayıt](https://registry.npmjs.org/next/16.5.1) |
| react | 19.3.1 | Arayüz; Next'in React 19 aralığında | [Kayıt](https://registry.npmjs.org/react/19.3.1) |
| react-dom | 19.3.1 | React ile aynı yama sürümü | [Kayıt](https://registry.npmjs.org/react-dom/19.3.1) |
| @supabase/supabase-js | 2.120.0 | Auth/veri erişimi; Node >=22 şartı karşılanıyor | [Kayıt](https://registry.npmjs.org/@supabase/supabase-js/2.120.0) |
| @supabase/ssr | 0.12.7 | Sunucu/istemci oturum yardımcıları; SDK ^2.114.0 aralığıyla uyumlu | [Kayıt](https://registry.npmjs.org/@supabase/ssr/0.12.7) |
| typescript | 6.0.3 | Kararlı TypeScript 6; gerçek uygulama tip kontrolü D Faz 2'de | [Kayıt](https://registry.npmjs.org/typescript/6.0.3) |
| tailwindcss | 4.3.5 | Ortak arayüz stilleri | [Kayıt](https://registry.npmjs.org/tailwindcss/4.3.5) |
| @tailwindcss/postcss | 4.3.5 | Tailwind ile aynı sürümde PostCSS eklentisi | [Kayıt](https://registry.npmjs.org/@tailwindcss/postcss/4.3.5) |
| postcss | 8.5.34 | Tailwind/Next stil derleme hattı | [Kayıt](https://registry.npmjs.org/postcss/8.5.34) |
| @types/node | 24.19.4 | Node 24 tip ailesi | [Kayıt](https://registry.npmjs.org/@types/node/24.19.4) |
| @types/react | 19.3.3 | React 19.3 tipleri | [Kayıt](https://registry.npmjs.org/@types/react/19.3.3) |
| @types/react-dom | 19.3.0 | React DOM 19.3 tipleri | [Kayıt](https://registry.npmjs.org/@types/react-dom/19.3.0) |
| @biomejs/biome | 2.6.10 | Tek lint/biçimlendirme aracı | [Kayıt](https://registry.npmjs.org/@biomejs/biome/2.6.10) |
| vitest | 5.1.2 | Saf analiz ve anlamlı iş kuralı testleri; gerektiğinde SDK ile geliştirme DB kontrolleri | [Kayıt](https://registry.npmjs.org/vitest/5.1.2) |
| vite | 8.4.2 | Vitest'in gerekli bağımlılığı; ayrı uygulama sunucusu kurulmaz | [Kayıt](https://registry.npmjs.org/vite/8.4.2) |
| @playwright/test | 1.65.2 | Giriş, temel tarayıcı akışları, klavye/dar ekran kontrolleri | [Kayıt](https://registry.npmjs.org/@playwright/test/1.65.2) |

İlk beş satır uygulama bağımlılığı, kalanlar geliştirme bağımlılığıdır. Test araçlarının kurulu olması testlerin yapıldığı anlamına gelmez. Grafik için ek paket seçilmedi; sade SVG/CSS ve erişilebilir veri tablosu kullanılacak.

### Lint seçimi

İlk aday eslint-config-next 16.5.1, TypeScript için <6.1.0 ister; güncel TypeScript 7.0.2 bu aralıkta değildir. ESLint 10.16.0 ile denenen aynı yapı, alt bağımlılık eslint-plugin-import 2.32.0 en fazla ESLint 9 kabul ettiği için sıkı npm çözümlemesinde reddedildi. Uyumlu ESLint 9.39.5 ise resmî olarak destek sonundadır. Bu nedenle **Biome 2.6.10** seçildi; eski ESLint zinciri pakete alınmayacak.

Next.js kurulum belgesi Biome seçeneğini destekler. Tip kontrolü ayrıca TypeScript ile yapılır. next build lint çalıştırmış sayılmaz; D Faz 2'de lint (Biome), typecheck (Next tip üretimi + tsc) ve build ayrı komutlarla geçti. [Next.js lint kurulumu](https://nextjs.org/docs/app/getting-started/installation), [ESLint destek durumu](https://eslint.org/version-support/), [Biome kurulumu](https://biomejs.dev/installation/quick-start/).

## Gerçek uyumluluk kontrolü ve sınırı

Depo dışındaki geçici dizinde seçilen 16 paketle deneme manifesti hazırlandı. Doğrulanan Node 24.23.0 / npm 11.21.3 ile şu komutlar geçti:

```text
npm install --package-lock-only --ignore-scripts --strict-peer-deps --engine-strict --no-audit --no-fund
npm audit --json
```

İlk komut bağımlılık ve engine aralıklarını çözümledi; yaşam döngüsü betikleri veya uygulama kurulumu çalıştırılmadı. İkinci komut geçici ağacın 183 bağımlılık kaydı için 0 bilinen açık bildirdi. Bu sonuç güvenlik garantisi veya çalışma zamanı testi değildir. Tam sürüm, bağımlılık aralığı, Node dosya özeti ve denetim özeti [C sürüm kanıtındadır](dogrulama/asama-C-surumler.json).

Geçici çözümleme kilidi **projenin kilit dosyası değildir** ve depoya taşınmadı. C kapanışında kökte package.json, package-lock.json veya node_modules yoktu. D Faz 2'de gerçek kurulumla yeni kilit üretildi; temiz tekrar kurulum npm ci ile doğrulandı. Sonraki kurulumlarda npm ci kullanılır. Yeni bulgu veya uyumsuzluk çıkarsa karar ve kilit birlikte güncellenir. --force veya --legacy-peer-deps ile uyumsuzluk gizlenmez.

## Supabase ve PostgreSQL

| Alan | Gerçek durum |
|---|---|
| Yetkili hesap / proje erişimi | Kullanıcının panelindeki gerçek SQL çıktısıyla doğrulandı; asistan CLI/MCP erişimi henüz kurulmadı. |
| Geliştirme projesi | **ulebuqbhambulpkmewkg**, StockMind / Free organizasyonu. Görünen proje adı ve gerçek bölge henüz ayrıca okunmadı. |
| PostgreSQL tam sürümü | **17.12**, server_version_num **170012**, veritabanı **postgres**; kullanıcı sorgu sonuç ekranını paylaştı. |
| Auth servis sürümü | Yönetilen hizmet; SDK sürümleri sabit, hizmet yaması sabitlenmiş değil. |
| İş tabloları / migration | D Faz 3 yerel migration tamamlandı. Uzak hedef E aşamasında doğrulanacak. |

C'nin hesap/proje erişimi ve PostgreSQL sürümü kabulü tamamlandı. Kanıt kullanıcı panelinden geldi; asistanın sorguyu çalıştırdığı veya CLI oturumu açtığı iddia edilmez. E aşamasında uzak migration öncesi araç bağlantısı hazırlanır. Kanıt ve sınırlar [Supabase hazırlığındadır](SUPABASE_HAZIRLIK.md).

## AI araçları

Codex kodlama desteği, Stitch D Faz 1 tasarımı için kullanılacak. Claude Opus 5.5 isteğe bağlı ikinci inceleyicidir; resmî duyurusu kontrol edildi, kullanıcının erişimi/kullanımı doğrulanmadı. Bunlar uygulama npm bağımlılığı değildir. Gerçekte kullanılan araç/model bilgisi ilgili devir kaydına yazılır.

## Modül sınırları

- Sayfa ve arayüz bileşenleri: ekranlar, form etiketleri, durum gösterimi.
- Stok modülü: doğrulamalar, normal hareket/düzeltme ayrımı, işlem oluşturma.
- Veri erişimi ve migration: kayıt, sorgu, kısıt, atomik işlem ve yetki.
- Analiz modülü: saf ve örnek verilerle test edilebilir hesaplamalar.

Karmaşıklık gerektirmeyen yerde sınıf üretmek OOP kalitesi sayılmaz. Tek sorumluluk, açık veri tipleri ve sınırları belli modüller esas alınır.

## D Faz 2 gerçek kurulum sonucu — 18 Aralık 2026

C sürümleri değiştirilmedi. Node 24.23.0 / npm 11.21.3 etkin süreçte; .nvmrc, engines.node 24.x ve packageManager npm@11.21.3 eşleşti. Windows x64 Node arşivi C'deki SHA-256 ile yeniden doğrulandı. Sistem varsayılanı 24.20.0 / 11.19.0 kaldı; kullanıcıya ait taşınabilir ortam ve oturum etkinleştirme betiği README'de.

16 doğrudan paketin C kaydı, manifest, yeni kilit ve node_modules sürümleri birebir aynı: [karşılaştırma](dogrulama/faz-2-surumler.json). npm install ve npm ci, engine-strict/strict-peer-deps açıkken geçti; --force/--legacy-peer-deps kullanılmadı. Kurulum denetimi 0 bilinen açık bildirdi; bu sonuç güvenlik garantisi değildir. Biome lint, bağımsız TypeScript kontrolü ve Next build geçti; uygulama, tarayıcı ve sınırlar [Faz 2 devrinde](devir/faz-2.md).

Bu oturumda [Next kurulum belgesi](https://nextjs.org/docs/app/getting-started/installation), [Biome yapılandırması](https://biomejs.dev/reference/configuration/) ve [Vercel Node desteği](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions) incelendi. Vercel 24.x desteği sürüyor; platform yama sürümünü yönetir. Yayın/hesap ayarı bu fazda yapılmadı. Biome 2.6.10'da önerilen kurallar `preset: recommended` ile seçildi. Next'in AGENTS.md üretimi ve yükseltme yönlendirmesi proje kurallarını/sabit sürümleri korumak için kapatıldı.
