# Resmî kaynaklar

Başlangıç listesinin tarihi: 7 Aralık 2026. Bu tarih, aşağıdaki tüm bağlantı ve sürüm iddialarının bu oturumda doğrulandığı anlamına gelmez. Araç/model ve kesin sürüm bilgileri C aşamasında, kurulum uyumu D Faz 2'de doğrulanacaktır. Proje iş kuralları ve faz sıralaması bu proje için hazırlanmış önerilerdir.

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
| K8 | [TypeScript download](https://www.typescriptlang.org/download/) | Proje bazlı sürüm kullanımı |
| K9 | [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) | Veri erişimi politikaları ve gizli anahtarların korunması |
| K10 | [Supabase database functions](https://supabase.com/docs/guides/database/functions) | Veritabanı işlevleri ve güvenli çağırma/yetki sınırları |
| K11 | [Vercel Git deployment](https://vercel.com/docs/git) ve [Node 26 LTS duyurusu](https://vercel.com/changelog/node-js-26-lts-is-now-generally-available-on-vercel) | Git tabanlı dağıtım ve desteklenen Node ana sürümü |

## B aşamasında doğrulanan mimari kaynaklar — 8 Aralık 2026

| Kaynak | Bu aşamada kontrol edilen bilgi | Kapsam sınırı |
|---|---|---|
| [Next.js başlangıç](https://nextjs.org/docs/app/getting-started) | React uygulama yapısı, sunucu/istemci bileşenleri ve veri işlemleri dokümantasyonu | Kesin sürüm seçilmedi; kurulum yapılmadı |
| [Supabase Auth](https://supabase.com/docs/guides/auth) | Kimlik doğrulama, oturum ve RLS ile erişim denetimi ilişkisi | Giriş yöntemi veya kullanıcı hesabı kurulmadı |
| [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) | Kayıt erişimini politika ifadeleriyle sınırlandırma | StockMind politikaları henüz yazılmadı veya test edilmedi |
| [Supabase veritabanı işlevleri](https://supabase.com/docs/guides/database/functions) | İşlevlerin yetki bağlamı ve çağırma izinlerinin ayrıca sınırlandırılması | Stok işlevi, migration veya veritabanı testi oluşturulmadı |

Makalede bu dört kaynağa doğrudan bağlantı verilir. Üstteki başlangıç listesinin diğer bağlantıları, model adları ve sürüm iddiaları bu B kontrolünün kapsamı dışındadır; doğrulanmış karar olarak kullanılmaz.

## Ders belgesi

Öğrencinin sağladığı “Final Proje Dosyası Şablonu.pdf”, 3 sayfa: künye, A-D ve E-F/imza bölümleri. Danışman Öğr. Gör. Celal DEMİR. Metindeki öğretmen gereksinimleri bu belgeden; D için tek ders/15 ayrı sohbet ve GitHub kullanıcı adı ise öğrencinin bu görüşmedeki açıklamalarından alınmıştır. A/B/C/E/F’nin faz sayısına dahil edilmemesi ve yalnız D’nin 15 faz olması son kullanıcı düzeltmesine dayanır.
