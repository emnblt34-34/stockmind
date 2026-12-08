# Resmî kaynaklar

Başlangıç listesi 7 Aralık 2026'da hazırlandı; B/C kontrolleri aşağıda ayrı kayıtlıdır. C'nin paket, destek ve araç kaynakları 8 Aralık 2026'da incelendi; gerçek uygulama kurulumu D Faz 2'de doğrulanacaktır. Proje iş kuralları ve faz sıralaması bu proje için hazırlanmış kararlardır.

| Kod | Kaynak | Kullanılan bilgi |
|---|---|---|
| K1 | [OpenAI - Best practices](https://learn.chatgpt.com/guides/best-practices) | Kalıcı AGENTS.md, kısa kapsam ve gerçek doğrulama yaklaşımı |
| K2 | [Anthropic - Claude Opus 5.5](https://www.anthropic.com/claude-opus-5-5) | Model adı ve resmî duyurusu; kullanıcının hesap limitleri doğrulanmış değildir |
| K3 | [Claude Code overview](https://code.claude.com/docs/en/overview) | Depoyu okuma/düzenleme, komut çalıştırma ve proje talimatları |
| K4 | [Google - Stitch tasarım güncellemesi](https://blog.google/innovation-and-ai/models-and-research/google-labs/stitch-ai-ui-design/) | Arayüz tasarımı, prototip ve DESIGN.md aktarımı |
| K4b | [Google Developers - Stitch](https://developers.googleblog.com/stitch-a-new-way-to-design-uis/) | Ön yüz kodu dışa aktarma; backend iş kuralları ayrıca geliştirilir |
| K5 | [Next.js installation](https://nextjs.org/docs/app/getting-started/installation) ve [support policy](https://nextjs.org/support-policy) | Kurulum bileşenleri ve 16.x destek durumu |
| K6 | [React versions](https://react.dev/versions) | React sürüm ailesi |
| K7 | [Tailwind CSS with Next.js](https://tailwindcss.com/docs/installation/framework-guides/nextjs) | Next.js ile kurulum yaklaşımı ve sürüm ailesi |
| K8 | [TypeScript 6.0 notları](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-6-0.html) ve [6.0.3 paket kaydı](https://registry.npmjs.org/typescript/6.0.3) | Seçilen kararlı TypeScript ailesi ve tam paket sürümü |
| K9 | [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) | Veri erişimi politikaları ve gizli anahtarların korunması |
| K10 | [Supabase database functions](https://supabase.com/docs/guides/database/functions) | Veritabanı işlevleri ve güvenli çağırma/yetki sınırları |
| K11 | [Vercel Git deployment](https://vercel.com/docs/git) ve [Node sürümleri](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions) | Git tabanlı dağıtım; seçilen Node 24.x desteği, yönetilen yama güncellemeleri |

## B aşamasında doğrulanan mimari kaynaklar — 8 Aralık 2026

| Kaynak | Bu aşamada kontrol edilen bilgi | Kapsam sınırı |
|---|---|---|
| [Next.js başlangıç](https://nextjs.org/docs/app/getting-started) | React uygulama yapısı, sunucu/istemci bileşenleri ve veri işlemleri dokümantasyonu | Kesin sürüm seçilmedi; kurulum yapılmadı |
| [Supabase Auth](https://supabase.com/docs/guides/auth) | Kimlik doğrulama, oturum ve RLS ile erişim denetimi ilişkisi | Giriş yöntemi veya kullanıcı hesabı kurulmadı |
| [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) | Kayıt erişimini politika ifadeleriyle sınırlandırma | StockMind politikaları henüz yazılmadı veya test edilmedi |
| [Supabase veritabanı işlevleri](https://supabase.com/docs/guides/database/functions) | İşlevlerin yetki bağlamı ve çağırma izinlerinin ayrıca sınırlandırılması | Stok işlevi, migration veya veritabanı testi oluşturulmadı |

Makalede bu dört kaynağa doğrudan bağlantı verilir. Diğer bağlantılar ve sürüm seçimi B kontrolünün kapsamı dışındaydı; sonraki C kontrolü aşağıda kayıtlıdır.

## C aşaması sürüm ve araç kaynakları — 8 Aralık 2026

| Kaynak | Kontrol edilen bilgi |
|---|---|
| [Node sürüm takvimi](https://nodejs.org/en/about/previous-releases), [dağıtım dizini](https://nodejs.org/dist/index.json), [24.23.0 özetleri](https://nodejs.org/dist/v24.23.0/SHASUMS256.txt) | Node 24 LTS; 24.23.0 / npm 11.21.3 seçimi, taşınabilir Windows dosyasının SHA-256 kontrolü |
| [Next.js kurulum](https://nextjs.org/docs/app/getting-started/installation), [destek politikası](https://nextjs.org/support-policy) | 16.x Active LTS, Biome seçeneği ve build'den ayrı lint |
| [React sürümleri](https://react.dev/versions), [Tailwind Next.js rehberi](https://tailwindcss.com/docs/installation/framework-guides/nextjs) | React 19.3 ve Tailwind 4.3 aileleri; kesin yamalar npm kayıtlarından |
| [Supabase SSR](https://supabase.com/docs/guides/auth/server-side/creating-a-client), [CLI girişi](https://supabase.com/docs/reference/cli/supabase-login) | SSR yardımcıları ve hesap bağlama akışı; yönetici iş kuralı ayrıca uygulanacak |
| [Vitest](https://vitest.dev/guide/), [Playwright](https://playwright.dev/docs/intro) | Saf testler ve tarayıcı akışları için ayrı araçlar; sürüm/engine/peer aralıkları npm kayıtlarından |
| [Biome](https://biomejs.dev/installation/quick-start/), [ESLint destek durumu](https://eslint.org/version-support/) | Tek lint/biçim aracı Biome 2.6.10; ESLint 9 destek sonunda olduğu için seçilmedi |
| [Supabase fiyatlandırması](https://supabase.com/pricing), [proje başlangıcı](https://supabase.com/docs/guides/getting-started/quickstarts/nextjs) | Ücretsiz geliştirme hazırlığı; gerçek hesap/organizasyon/proje erişimi ayrıca doğrulanacak |

Tam 16 paket sürümü, yayımlayan ekibin registry.npmjs.org üzerindeki sürüm kayıtlarından okundu; kaynak URL'leri ve bağımlılık aralıkları [makinece okunabilir kayıtta](dogrulama/asama-C-surumler.json) ve [teknoloji tablosunda](TEKNOLOJILER.md) bulunur. npm çözümlemesi ve audit, depo dışındaki geçici dizinde çalıştı; gerçek uygulama kurulumu değildir.

K1–K4/K4b'nin resmî sayfaları C'de açıldı. Claude Opus 5.5 duyurusu doğrulandı; kullanıcının bu modele eriştiği veya kullanıldığı sonucu çıkarılmaz. Stitch'in alınabilen gerçek tasarım çıktıları D Faz 1'de kaydedilecektir. Yönetilen araçlara uygulama paket sürümü gibi sabit bir kurulum sürümü atanmaz.

## Ders belgesi

Öğrencinin sağladığı “Final Proje Dosyası Şablonu.pdf”, 3 sayfa: künye, A-D ve E-F/imza bölümleri. Danışman Öğr. Gör. Celal DEMİR. Metindeki öğretmen gereksinimleri bu belgeden; D için tek ders/15 ayrı sohbet ve GitHub kullanıcı adı ise öğrencinin bu görüşmedeki açıklamalarından alınmıştır. A/B/C/E/F’nin faz sayısına dahil edilmemesi ve yalnız D’nin 15 faz olması son kullanıcı düzeltmesine dayanır.
