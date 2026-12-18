# D Faz 3 devir kaydı

- Ana aşama: D.
- D faz numarası: 3 — Veritabanı modeli ve migration.
- Tarih: 18 Aralık 2026, Europe/Istanbul.
- Teknik durum: **TAMAMLANDI — gerçek yerel PostgreSQL kapsamında**.
- Danışman değerlendirmesi: **INCELENMEDI**.
- Araç/model: Codex (GPT-6 tabanlı; kesin alt sürüm görünmüyor), PowerShell, Python, Node/npm, PostgreSQL/psql/initdb/pg_ctl 17.12, Playwright/Edge, Git/GitHub CLI ve resmî belgeler. İlk hazırlıkta pglast 7.25 ve Supabase CLI 3.5.0 kullanıldı. Alt ajan kullanılmadı.

## Kullanıcı kararı ve kapsam

AGENTS.md, DURUM.md, roadmap/faz-3.md ve Faz 2 devri okundu; Faz 2 teknik olarak tamamlanmıştı. İlk çalışma Supabase araç bağlantısında takıldı. Kullanıcı önce Supabase işini erteledi, ardından **sunucu işini sonraya bırakıp önce yerelde çalışmayı** istedi. Yerel veritabanı yaklaşımı açıklanarak ilerlenildi. Bu bir öğretmen onayı veya öğrenci öğrenme cevabı değildir.

Faz 3'ün migration/kısıt/izin kabulü gerçek yerel PostgreSQL'e taşındı. Uzak Supabase projesine işlem yapılmadı. Giriş/oturum, kategori/ürün işlevleri, stok RPC'leri ve sonraki fazlar uygulanmadı. Arayüz aynı dört önizleme sayfasıdır; gerçek DB kurulumu bütün uygulama işlevlerinin tamamlandığı anlamına gelmez.

## Yapılanlar ve değişen dosyalar

| Dosya/grup | Sonuç |
|---|---|
| [Migration](../../supabase/migrations/20261218000000_initial_inventory.sql) | İlk hazırlıktaki dosya değiştirilmeden yerel DB'ye uygulandı: dört tablo, FK/unique/CHECK, indeks, geçmiş koruma trigger'ı, RLS/REVOKE. |
| [use-postgres.ps1](../../scripts/use-postgres.ps1) | Resmî 17.12-4 Windows ZIP'i SHA-256 ile doğrular; yalnız bin/lib/share çıkarılır, global kurulum yapılmaz. |
| [local-db.ps1](../../scripts/local-db.ps1) | Start/Stop/Status/Migrate/Test/TestAnonymous/Inspect; DPAPI parolası, loopback/SCRAM, hedef/sürüm kontrolü, migration SHA-256 geçmişi, geri alınan gerçek testler. |
| [Yerel bootstrap](../../supabase/local/bootstrap.sql) | Yerel roller, minimal Auth FK/test tablosu, özel ortam işareti ve migration geçmişi. Buluta uygulanmaz. |
| [Ön kontrol](../../supabase/verification/phase3-preflight.sql), [yerel inceleme](../../supabase/verification/phase3-local-inspect.sql) | Gerçek sürüm/locale/izin/metadata; ilk ön kontrolün lc_collate sorgusu pg_database kullanılarak düzeltildi. |
| [SQL kontrolleri](../../supabase/tests/phase3-schema.sql) | Hazırlanan kontrol seti değişmeden gerçek DB'de çalıştı; 270 PASS. |
| [Anonim HTTP betiği](../../scripts/check-db-anon.mjs), [config](../../supabase/config.toml) | İlk hazırlık korunuyor; uzak HTTP kontrolü çalıştırılmadı. |
| [Yerel geliştirme](../LOCAL_GELISTIRME.md), [veri modeli](../VERITABANI_MODELI.md) | Kurulum/çalıştırma, veri modeli ve yerel/bulut/Auth sınırları. |
| [Kanıt](../dogrulama/faz-3/sonuclar.json), aynı dizindeki local-* dosyaları | Gerçek DB metaverisi, SQL sonuçları, TCP erişim reddi, 16 ekran kontrolü ve kaynak hash'leri. ilk-hazirlik.json önceki engeli tarihsel olarak korur. |
| DURUM.md, ROADMAP.md, roadmap/faz-3.md, README.md | Yerel başarı, sonraki iş yeni sohbette D4; bulut sonraya bırakıldı. |
| docs/TEKNOLOJILER.md, docs/TEST_PLANI.md, docs/SUPABASE_HAZIRLIK.md, bu kayıt | Aynı 17.12 sürümüyle yerel doğrulama; bulut ve tam uygulama testleri ayrıca bekliyor. |

Uygulama kaynakları, 16 npm bağımlılığı/kilit, AGENTS.md, mevcut .gitattributes LF/PDF ayarları, C sürüm kanıtı, önceki faz devirleri ve Stitch tasarımları korunur. Önceki devam promptu tarihsel engel içindir; güncel geçiş Faz 4 promptudur.

## Gerçek ortam ve kararlar

- Yerel uygulama: **http://127.0.0.1:3000**; mevcut Node süreci korundu.
- Yerel DB: **127.0.0.1:54329/stockmind_dev**, PostgreSQL **17.12 / 170012**, UTF-8, ICU **tr-TR**, Europe/Istanbul.
- Kaynak: EDB `postgresql-17.12-4-windows-x64-binaries.zip`; resmî SHA-256 **a8cc32b7b87f849fe02f53a07a08f5f3fea1941bd607d347f1454e0502806a08** eşleşti. 17.12 motor sürümü değişmedi; 4 Windows paket revizyonudur.
- Araç/veri dizinleri kullanıcının `%LOCALAPPDATA%/StockMind` alanında, Git dışındadır. Windows servisi/global PATH değişikliği veya Docker kurulumu yapılmadı. Yönetim parolası rastgele, DPAPI ile kullanıcıya bağlı korunur; geçici initdb parola dosyasının kaldırıldığı gözlendi.
- DB sadece loopback dinler. HBA ve parola saklama SCRAM-SHA-256; trust kullanılmaz. Yönetim hesabı uygulama kullanıcılarına açılmamalıdır.
- Migration ve hash kaydı tek transaction'dadır. Yerel `stockmind_local.migrations`, Supabase'in uzak geçmişi değildir. Uygulanmış dosya değiştirilirse betik durur; veri resetlenmez.
- `auth.users` sadece FK/test sözleşmesidir; Supabase Auth, JWT ve PostgREST hizmetleri yoktur. Gerçek kullanıcı hesabı eklenmedi. D4 oturum/erişim işini gerçekten uygulamalıdır.
- Kanonik ASCII SKU, tam/pozitif miktar, negatif olmayan stok, gerekçeli düzeltme, tek açılış/istek kimliği ve FK/immutable geçmiş kuralları şemada tanımlı. Stok atomikliği/eş zamanlılığı ve aynı içerikte tekrar istek yanıtı D7–D9'un işidir.

## Gerçek kontroller

| Kontrol | Gerçek sonuç |
|---|---|
| Temiz yerel ortam | Ön kontrolde public iş tablosu/politika/işlev yoktu; doğru stockmind_dev ve 17.12 doğrulandı. |
| `local-db.ps1 -Action Migrate` | Migration uygulandı; 25 SQL statement ve geçmiş kaydı başarılı. |
| `local-db.ps1 -Action Test` | **270 assertion PASS**. SKU/kategori, sayı sınırları/kesir/NaN/sonsuz, FK, gerekçe, istek/açılış benzersizliği, geçmiş değişmezliği, üç gerçek rolün ACL/işlem reddi ve RLS denetlendi. |
| RLS'nin ayrı sınanması | Transaction içinde geçici SELECT grant'iyle anon/authenticated sıfır satır gördü; ardından grant'ler geri alındı. Post-rollback metaverisi API rollerinin yetkisizliğini doğruladı. |
| Fixture geri alma | auth.users dahil beş veri tablosu boş; sentetik kayıtlar kalmadı. Bakiye fixture'ı kendi hareketiyle aynı transaction'daydı. |
| `local-db.ps1 -Action TestAnonymous` | Gerçek parolasız anon TCP isteği reddedildi: exit 2 / `fe_sendauth: no password supplied`. HTTP testi değildir. |
| Stop / Start / Migrate | DB yeniden başlatıldı; aynı migration SHA-256 ile Already applied olarak atlandı, ikinci kayıt oluşmadı. |
| `local-db.ps1 -Action Inspect` | Dört tabloda RLS=true/policyCount=0; API rollerinin tablo/işlev yetkisi yok. Türkçe I/İ/Ö/Ü/Ç/Ğ/Ş dönüşümü geçti. |
| `npm run check:shell` | Node 24.23.0 / npm 11.21.3; Playwright/Edge 159.0.4402.55. Dört rota × 1440/768/390/320 px = 16 HTTP 200; gezinme, klavye, mobil menü, 404 başarılı; hata/harici istek yok. Masaüstü ekranı görsel incelendi. |
| İlk gerçek hata | `current_setting('lc_collate')` tanınmadı; ön kontrol locale bilgisini pg_database'den okuyacak şekilde düzeltildi. Sonraki gerçek migration/test geçti. İlk hata başarı sayılmadı. |

Önceki pglast sözdizimi başarısı başlangıçta gerçek DB sonucu değildi; artık yukarıdaki gerçek PostgreSQL çalıştırmaları vardır. Uygulama/TS/paketler değişmediği için lint/typecheck/build tekrar çalıştırılmadı; ilk hazırlıktaki lint kaydı tarihsel kanıttadır.

Son belge/kanıt kontrolünde 122 yerel Markdown hedefi mevcut; JSON, kaynak SHA-256 değerleri, üç yerel kabul maddesi ve sınırlı başarı ifadeleri doğrulandı. Belirtilen token/özel anahtar/JWT/parolalı URL örüntüleri bulunmadı. İlk migration, uygulama/paketler, AGENTS.md ve Faz 2 devri için HEAD farkı yok; `git diff --check` geçti. Parola dosyası Git dışında ve tek erişim kaydına sahip; geçici initdb parola dosyası yok.

## Açık konular ve sonraya bırakılanlar

Yerel D3 kabulünü engelleyen konu kalmadı. Supabase bulut proje adı/bölgesi/güncel sürümü, gerçek Auth yapısı, uzak migration/izin geçmişi ve anonim HTTP denetimi buluta geçişte yapılacak. C panelindeki uzak 17.12 kaydı yeni bir uzak sorgu gibi sunulmaz. Kategori karşılaştırması hedefteki locale ile ayrıca eşleştirilmelidir.

T01–T27 tam uygulama akışları, Supabase giriş/oturum/HTTP, stok RPC atomikliği/eş zamanlılığı, analiz ve CSV çalıştırılmadı. Mevcut UI önizlemedir. Öğrenci cevabı ve öğretmen onayı bekliyor. Faz 4 bu sohbette başlatılmadı.

## Git kaydı

- Depo: https://github.com/emnblt34-34/stockmind; dal main.
- İlk hazırlık: `bab46cbd79777c9d03cd5f81c695aed63b79cf48`; ilk kapanış `62dd313d38877cf3d2228dc75ffc8502675f3519`; erteleme `8aeb6c286553794be225e00949b70919256d669b`. Üçü de origin/main üzerinde doğrulanmıştı.
- Yerel geliştirmeye başlarken HEAD `8aeb6c286553794be225e00949b70919256d669b`, çalışma ağacı temizdi.
- Yerel uygulama/kabul içerik commit'i: `6fe70363b86ce32244351e90a2b84e964d7c43e8` — `feat: D Faz 3 yerel PostgreSQL ortamini kur ve dogrula`; 22 dosya. origin/main'a gönderildi ve `git ls-remote` aynı kimliği döndürdü; çalışma ağacı temizdi.
- Gerçek gönderim bilgisi ayrı kapanış commit'inde tutulur. Kapanışta depodaki mevcut genel LF/PDF .gitattributes kuralları korundu; yalnız SQL'e daraltılan ara değişiklik geri alındı. Kapanışın kendi kimliği tahmin edilmez.

## Öğrenme kontrolü ve sonraki iş

Anlama sorusu: **Yerel PostgreSQL'de geçen bir test neden buluttaki aynı kontrolün de geçtiği anlamına gelmez?**

Öğrencinin gerçek cevabı bekleniyor. Sonraki iş yalnız yeni sohbette [D Faz 4](../../prompts/faz-4-baslat.txt). Yerel çalışma önceliği korunur; sonraki faz bu sohbette uygulanmadı.
