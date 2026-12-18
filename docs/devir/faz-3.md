# D Faz 3 devir kaydı

- Ana aşama: D.
- D faz numarası: 3 — Veritabanı modeli ve migration.
- Tarih: 18 Aralık 2026, Europe/Istanbul.
- Araç/model: Codex (GPT-6 tabanlı; kesin alt sürüm görünmüyor), PowerShell, Python, Node/npm, Supabase CLI 3.5.0, Git/GitHub CLI, Biome ve resmî web belgeleri. Geçici, uygulamadan ayrı pglast 7.25 kullanıldı. Eklenti keşfi için `plugin-management` becerisi kullanıldı; alt ajan kullanılmadı.
- Teknik durum: **BLOKE** — kullanıcı Supabase çalışmasını şimdilik erteledi; kaynak dosyaları hazır, gerçek geliştirme DB kabulü eksik.
- Danışman değerlendirmesi: **INCELENMEDI**.

## Son kullanıcı kararı ve giriş denemesi

18 Aralık 2026'da kullanıcı yeniden denemeyi istedi. Doğrudan Chrome başlatma yine `blocked by policy` ile reddedildi; Supabase CLI 3.5.0'ın kendi giriş akışı tarayıcıyı açtı ve Supabase başlıklı bir Chrome penceresi gözlendi. Kullanıcının “tamam” yanıtı sonrası proje listelemesi yine `Access token not provided` döndürdü; CLI doğrulama kodu bekliyordu. Kodu sohbete almadan girebilmesi için görünür PowerShell açıldı; giriş süreci ve terminal penceresi gözlendi.

Kullanıcı ardından **“supabase şimdlik iptal ediyoruz”** dedi. Yalnız bu iş için açılan Supabase giriş süreci ve yardımcı PowerShell kapatıldı. Token/kod/parola alınmadı veya kaydedilmedi. Başarılı giriş, migration veya DB testi iddia edilmez. Kullanıcı yeniden istediğini belirtmedikçe yeni Supabase işlemi başlatılmaz. Bu karar teknoloji değişikliği veya projenin silinmesi olarak yorumlanmadı.

Bu devam çalışmasında yalnız DURUM.md, ROADMAP.md, roadmap/faz-3.md, README.md, docs/SUPABASE_HAZIRLIK.md, bu devir, docs/dogrulama/faz-3/sonuclar.json ve prompts/faz-3-devam.txt güncellendi. SQL/uygulama kaynakları değişmedi; sözdizimi ve uygulama kontrolleri tekrar çalıştırılmadı. Önceki hazırlık/engel kayıtları aşağıda tarihsel olarak korunur. Sonraki iş ancak kullanıcının yeniden başlatma talebiyle aynı Faz 3'tür.

Erteleme kaydı doğrulaması: 8 dosyada 86 yerel Markdown hedefi mevcut; JSON/erteleme alanları ve dört durum kaydı tutarlı; SQL SHA-256 değerleri önceki kanıtla eşleşiyor. Üç DB kabulü NOT_RUN olarak korundu; `git diff --check` geçti. Uygulama veya DB testi bu dokümantasyon değişikliği için tekrar çalıştırılmadı.

## Ön koşul ve kapsam

AGENTS.md, DURUM.md, roadmap/faz-3.md ve docs/devir/faz-2.md okundu. Faz 2 teknik olarak TAMAMLANDI; başlangıç ön koşulu sağlandı. Gerekli iş kuralları, test planı, Supabase hazırlığı, ROADMAP, kurulum/sürüm dosyaları seçilerek incelendi. Diğer fazların görev dosyaları topluca okunmadı. Başlangıç dalı `main`, HEAD `3b7d9a88a1657e73b2035d9f909c5db916998dcb`; çalışma ağacı temizdi. GitHub API varsayılan `main` dalını ve push yetkisini doğruladı.

Yalnız D Faz 3 uygulandı. D4 erişim politikası/giriş ekranı, ürün/kategori işlevleri ve D7–D9 stok RPC'leri eklenmedi. Uygulama sürümleri, npm kilidi, önceki devirler ve tasarım dosyaları değiştirilmedi. Arayüz aynı kaldı; UX metinleri bu fazda model açıklaması ve kontrol hatalarıyla sınırlı.

## Yapılanlar ve değişen dosyalar

| Dosya/grup | Gerçek çıktı |
|---|---|
| [Migration](../../supabase/migrations/20261218000000_initial_inventory.sql) | `allowed_users`, `categories`, `products`, `stock_movements`; FK/unique/CHECK, gerekli indeksler, geçmiş hareketi değiştirme/silme/truncate engeli, RLS ve açık REVOKE. Yerel dosya; henüz uygulanmadı. |
| [Supabase config](../../supabase/config.toml) | Yerel proje kimliği, PostgreSQL ana sürüm 17, migration açık/seed kapalı. Uzak bağlantı kanıtı değildir. |
| [Ön kontrol](../../supabase/verification/phase3-preflight.sql) | Gerçek sürüm/locale, tablo/politika/grant/işlev/default ACL/Auth trigger incelemesi; mevcut iş tablosunda durma. Salt okunur; henüz DB'de çalıştırılmadı. |
| [SQL kontrolleri](../../supabase/tests/phase3-schema.sql) | Yalnız boş iş tablolarında sentetik fixture, kısıt ve gerçek rol değişimiyle izin/RLS kontrolleri. Tüm fixture ve geçici izinler rollback. Hazırlandı; çalıştırılmadı. |
| [Anonim API kontrolü](../../scripts/check-db-anon.mjs) | Doğru proje URL'si ve yayımlanabilir anahtar doğrulaması; gerçek HTTP 401/403 + SQLSTATE 42501 arar. Yanlış anahtar veya eksik tablo başarı sayılmaz; veri/token yazdırmaz. Eksik ayarda durduğu gözlendi. |
| [Veri modeli/kurulum](../VERITABANI_MODELI.md) | ER ilişkileri, alan kararları, normalleştirme, yetki ve faz sınırları, tekrar kurulum sırası, gerçek CLI 3.5.0 bayrakları. |
| [Doğrulama kaydı](../dogrulama/faz-3/sonuclar.json) | Gerçek sözdizimi sonuçları, dosya SHA-256 değerleri, bağlantı/API ayar hataları; DB sonuçları `NOT_RUN`. |
| [Devam promptu](../../prompts/faz-3-devam.txt) | Gerçek engel ve gereken dosyalarla yalnız aynı Faz 3'e devam. |
| DURUM.md, ROADMAP.md, roadmap/faz-3.md | Aktif aşama D / aktif faz 3 ayrı; Faz 3 BLOKE, kabul maddeleri açık. |
| README.md, docs/SUPABASE_HAZIRLIK.md, docs/TEST_PLANI.md, bu kayıt | Yerel hazırlık ile gerçek DB kabulünün ayrımı; önceki C panel kanıtı korundu. |

## Temel kararlar

- `numeric` + tamlık/aralık kontrolü, kesirli adetlerin sütun dönüşümünde yuvarlanmasını önlemek için seçildi. Bakiye/eşik/günler negatif olamaz; hareket miktarı pozitiftir. Üst sınır 2.147.483.647 adettir/gündür.
- DB kanonik ASCII büyük harf SKU bekler. D6 sunucusu dış boşluğu kaldırıp büyük harfe çevirecek; hem ham uygunsuz biçim hem kanonik tekrar DB'de reddedilmek üzere tanımlı. Kategori karşılaştırması DB `lower`/locale davranışına dayanır; gerçek locale/Türkçe harf davranışı bağlantıdan sonra gözlenmelidir.
- İzin listesinde tek etkin yönetici kısmi unique indeksle sınırlıdır. Geçmiş aktörler pasifleştirilebilir; ilişkiler silinmez. Auth kaydı otomatik izin oluşturmaz.
- Başlangıç bakiye varsayılanı 0; kalıcı seed yok. Tek açılış ve benzersiz istek kimliği şemada tanımlı. Atomik stok işlevi, arşivli ürüne hareket denetimi, tekrar istekte aynı sonucu döndürme ve farklı içerik çakışması sonraki ilgili fazların işidir; burada test edilmiş sayılmaz.
- Tüm iş tablolarında RLS, politikasız başlangıç ve `PUBLIC`/`anon`/`authenticated`/`service_role` için REVOKE tanımlandı. Trigger işlevi SECURITY INVOKER ve boş search_path kullanır; EXECUTE izinleri de kaldırıldı. Başka proje nesnelerinin izinleri değiştirilmez. Yönetim rolüyle başarılı sorgu son kullanıcı yetki kanıtı sayılmaz.
- Zamanlar timestamptz; iş günü Europe/Istanbul. İzleme başlangıcı açık kayıttır. Arşiv `archived_at` ile, hareket düzeltmesi yeni gerekçeli kayıtla temsil edilir. Ürün/kategori FK'leri RESTRICT'tir.

## Gerçek kontroller

| Kontrol | Gözlenen sonuç |
|---|---|
| Ön koşul / çalışma ağacı | Faz 2 teknik olarak tamamlanmış; başlangıç ağacı temiz |
| GitHub yetkisi | API: varsayılan dal main, push=true |
| Süreç araçları | Projenin use-node.ps1 dosyasıyla Node 24.23.0 / npm 11.21.3; Supabase CLI 3.5.0. CLI 3.7.0 önerisi uygulanmadı. Sistem sürümleri değiştirilmedi. |
| Supabase proje listeleme | İlk ve kullanıcı giriş isteği sonrasındaki denemeler çıkış 1, `Access token not provided` |
| Giriş akışı | CLI doğrulama kodu istemine ulaştı; tamamlanmadan iptal edildi. Başarılı giriş iddia edilmez; kod/token saklanmadı. |
| Chrome/etkileşimli pencere | Kullanıcı istedi; açma işlemleri otomatik onay incelemesinde `blocked by policy` ile reddedildi. Kullanıcının kendi terminalinde çalıştıracağı komut paylaşıldı. |
| Eklenti | Supabase bulundu; bağlı değildi. Bağlantı önerisi yetkilendirme sayılmadı. |
| SQL sözdizimi | pglast 7.25 / PostgreSQL 17.7 parser ile 3 dosya, 47 SQL statement geçti; PL/pgSQL gövdeleri de parse edildi. Gerçek sunucu/nesne bağlama veya SQL yürütmesi değildir. |
| TOML | Python tomllib ile parse edildi; major_version=17, seed kapalı |
| JS sözdizimi | `node --check scripts/check-db-anon.mjs` geçti |
| Biome | Yeni betik biçimlendirildi; `npm run lint` 26 dosyada başarılı. SQL/Markdown dosyaları Biome'un SQL doğrulaması sayılmaz. Kanıt JSON'u mevcut Biome kapsamı dışında olduğundan ayrı format çağrısı dosya işlemedi; JSON Python ile üretildi/okundu. |
| Anonim API betiği | `.env.local` yok; `Doğrulanmış geliştirme projesinin Supabase URL ayarı gerekli.` hatasıyla çıkış 1. Ağ isteği yapılmadı. Bu sonuç anonim erişim reddi değildir. |
| Belge / kaynak doğrulaması | 15 değişen/yeni dosyada 96 yerel Markdown hedefi mevcut; dört durum kaydı BLOKE, üç kabul maddesi açık; SQL SHA-256 değerleri kanıtla eşleşiyor. Belirtilen token/özel anahtar/JWT/parolalı URL örüntüleri bulunmadı. |
| Korunan dosyalar / Git biçimi | package.json, package-lock.json, .nvmrc, AGENTS.md, Faz 2 devri ve src için HEAD farkı yok; `git diff --check` geçti. |

`pglast` yalnız `%TEMP%/stockmind-faz3-sql-tools` altında, uygulama bağımlılığı dışında kuruldu. package.json/package-lock.json değişmedi; uygulamanın tek paket yöneticisi npm olarak kaldı. Resmî [migration](https://supabase.com/docs/guides/deployment/database-migrations), [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [işlev](https://supabase.com/docs/guides/database/functions) ve [numeric](https://www.postgresql.org/docs/17/datatype-numeric.html) belgeleri incelendi.

İlk belge denetiminde PowerShell–Python stdin kodlaması Türkçe başlığı bozduğu için karşılaştırma durdu. UTF-8 ile tekrar çalıştırıldı; kayıt metni düzeltildi ve son kontrol geçti. Bu ara hata DB test sonucu değildir.

## Açık engel ve çalıştırılmayanlar

**Yetkili Supabase araç erişimi yok.** Proje referansı `ulebuqbhambulpkmewkg`, PostgreSQL 17.12 / 170012 ve panel erişimi yalnız önceki C kullanıcı kanıtına dayanıyor. Projenin güncel adı/bölgesi/sürümü, tablo/işlev izinleri ve migration geçmişi bu çalışmada sunucudan okunamadı. İlgili env değişkeni veya `.env.local` bulunmadı. Bağlantı sağlandıktan sonra [model belgesindeki](../VERITABANI_MODELI.md) sırayla ilerlenir; var olan veri sıfırlanmaz.

Üç kabul ölçütü de **açık**: temiz geliştirme ortamına migration uygulama, gerçek kısıt reddi ve gerçek anonim veri erişimi reddi. SQL kontrol seti hazır olsa da çalıştırılmadı; sonradan nesne/izin bağlama veya ortam farkı hatası çıkabilir. Sintaks başarısı bunları garanti etmez. C sürümü sessizce değiştirilmez.

Typecheck/build ve tarayıcı kontrolleri bu fazda çalıştırılmadı; uygulama/TS/arayüz veya paketler değişmedi. Vitest, T01–T27, stok atomikliği/eş zamanlılığı, oturum ve izinli yönetici akışları çalıştırılmadı. Faz 4 başlatılmadı. Öğrenci cevabı ve öğretmen onayı üretilmedi.

## Git kaydı

- Depo: https://github.com/emnblt34-34/stockmind; dal main.
- Başlangıç HEAD: `3b7d9a88a1657e73b2035d9f909c5db916998dcb`.
- İçerik commit'i: `bab46cbd79777c9d03cd5f81c695aed63b79cf48` — `feat: D Faz 3 veritabani modelini ve migration kontrollerini hazirla`; 15 dosya.
- `git diff --cached --check` geçti. İçerik commit'i `origin/main` dalına başarıyla gönderildi; `git ls-remote origin refs/heads/main` aynı tam kimliği döndürdü. Gönderim sonrası çalışma ağacı temizdi.
- Bu gerçek gönderim bilgisi ayrı kapanış commit'inde tutulur; kaydın kendi commit kimliği tahmin edilmez. Commit/push başarısı Faz 3 DB kabulünün tamamlandığı anlamına gelmez.
- İlk kapanış commit'i `62dd313d38877cf3d2228dc75ffc8502675f3519` de origin/main üzerinde aynı kimlikle doğrulandı. Sonraki kullanıcı ertelemesi ayrı dokümantasyon kaydıdır; bu kaydın kendi commit kimliği Git geçmişinden okunur.

## Öğrenme kontrolü ve devam

Anlama sorusu: **Migration dosyasının hazır olması ile geliştirme veritabanında doğrulanmış olması arasındaki fark nedir?**

Öğrencinin gerçek cevabı: Bekleniyor. Danışman değerlendirmesi INCELENMEDI.

Sonraki iş aynı D Faz 3'tür: [tam devam promptu](../../prompts/faz-3-devam.txt). Faz 4 geçiş promptu verilmez; ancak bütün D3 kabul ölçütleri gerçekten geçince yeni sohbette Faz 4'e geçilebilir.
