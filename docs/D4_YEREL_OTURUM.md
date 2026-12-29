# D Faz 4: yerel oturum ve erişim

Next.js `http://127.0.0.1:3000`, PostgreSQL `127.0.0.1:54329/stockmind_dev` üzerinde çalışır. Supabase hizmeti, anahtarı ve uzak bağlantı kullanılmaz. Bu yapı yalnız yerel geliştirme içindir; E'de Supabase Auth ve HTTPS üzerinde yeniden doğrulanır.

## Kurulum ve yönetici hesabı

Proje kökünde PowerShell:

```powershell
. .\scripts\use-node.ps1
npm ci
.\scripts\local-db.ps1 -Action Start
.\scripts\local-auth.ps1 -Action Setup
.\scripts\local-auth.ps1 -Action CreateAdmin
npm run dev
```

`Setup` kimlik şemasını, iki kısıtlı rolü ve ortak erişim migration'ını kurar. Tekrarında SHA-256 geçmişini kontrol eder; uygulanmış dosya değişirse durur. Veri sıfırlamaz. `CreateAdmin` e-posta ve **gizli parola girişini** terminalde ister; 12–128 karakter sınırını Better Auth uygular. Mevcut etkin yönetici varsa başka hesap atamaz. Parola sohbete, komut argümanına veya Git'e yazılmaz.

**29 Aralık 2026:** Kullanıcının isteğiyle isteğe bağlı `-Action DemoLogin` eklendi; giriş admin / admin olur, yalnız yerel deneme içindir ([kayıt](devir/gelistirme-1.md)). Aşağısı 18 Aralık'taki durumdur.

Kullanıcının tercihiyle **kalıcı hesap oluşturulmadı; kendisi kuracak**. Sentetik test hesapları temizlendi. Hazır yönetici parolası veya otomatik giriş yoktur. `/giris` üzerinden giriş yapılır. Bütün sayfalar izinli oturum ister.

Güvenilir yerel terminalden bütün oturumları iptal etmek için `./scripts/local-auth.ps1 -Action RevokeSessions` kullanılır. Hesap/iş verisi silinmez. İzin kaldırma, DB yöneticisinin `allowed_users.is_active=false` işlemidir. İstemci bu tabloyu okuyamaz/değiştiremez; DB en fazla bir etkin yöneticiye izin verir.

## Güvenlik sınırları

- Better Auth **1.7.30** kendi parola doğrulamasını ve DB oturumlarını yönetir; özel hash/parola sistemi yazılmadı. Sunucu işlemleri kütüphanenin HTTP işleyicisinden geçer; giriş sınırı 60 saniyede 5'tir. Yerel IP'yi sunucu belirler, istemci forwarding başlıkları kullanılmaz. Genel `/api/auth/*` uçları açılmaz; kayıt kütüphanede de kapalıdır.
- Çerez HttpOnly, SameSite=Lax, Path=/; mutlak süre sekiz saattir. Oturum yenileme ve çerezde oturum önbelleği kapalı. **Yerel HTTP nedeniyle Secure=false**; bu karar internete yayın için uygun sayılmaz. Next.js ve sunucu işlemlerinin Origin kontrolleri korunur.
- Korunan düzen ve her sayfa `requireAdmin` kullanır. Veri işlemi kendi erişim kontrolünü yapar; layout görünürlüğü tek güvenlik sınırı değildir. Hata durumunda erişim verilmez. Sır/hash/token istemci bileşenlerine veya JSON yanıtına gönderilmez.
- `stockmind_app`, yalnız `authenticated` rolünün izinlerini devralır (D5–D9'da sınırlı yazma izinleri eklendi); sahip/süper kullanıcı/BYPASSRLS değildir. Aynı havuz bağlantısında BEGIN → `set_config(..., true)` → DB izin kontrolü → sorgu → COMMIT/ROLLBACK uygulanır. Rollback başarısızsa bağlantı atılır. Bağlamdaki token yalnız Better Auth tarafından doğrulanmış oturumdan gelir; istek gövdesinden kimlik alınmaz.
- Yerel `auth.jwt()` JWT üretmez veya istemci claims'ine güvenmez: token'ı gerçek Better Auth oturum satırı ve süresiyle eşleştirir. `auth.sessions` gerçek oturum tablosunun görünümüdür. Ortak `public.is_allowed_admin()` ayrıca etkin `allowed_users` satırını kontrol eder. Boş/izinsiz/süresi dolmuş/iptal edilmiş oturum RLS'den satır alamaz.
- `stockmind_auth` kimlik/parola tablolarını okur, oturum ve deneme sayacı tablolarını yönetir; iş verisine/izin atamasına erişemez ve kullanıcı tablosuna INSERT yapamaz. Hesap kurma yalnız çevrimdışı yönetim betiğindedir. Kurulum hesabı Next.js tarafından kullanılmaz.
- `GET /api/erisim`, izinli oturumla RLS üzerinden gerçek ürün sayısını okur; ürün yönetimi değildir. POST oturumsuzsa 401, izinsizse 403, yetkiliyse 405 döner; yazma işlemleri bu adresten değil, sayfalardaki sunucu işlemlerinden yapılır. Hata erişim vermez; yanıtlar `private, no-store` kullanır.

## Dosyalar, sırlar ve geçiş

Rastgele oturum sırrı ve **yalnız kısıtlı rollerin** parolaları, Git dışındaki `%LOCALAPPDATA%\StockMind\auth-local\runtime.json` dosyasındadır. Dizin ACL'si mevcut Windows kullanıcısıyla sınırlıdır; Next dosyayı yalnız sunucuda okur. Önceki DPAPI yönetim parolası yalnız kurulum/test işleminin ortamında kullanılır ve temizlenir; uygulama ayarına alınmaz.

`supabase/local/phase4-identity.sql`, `phase4-identity-defaults.sql` ve `phase4-auth-contract.sql` yalnız yereldir. Ortak erişim `supabase/migrations/20261218010000_admin_access.sql` içindedir. E'de yerel sözleşme yerine gerçek Supabase Auth nesneleri kullanılacak. İlk D3 migration'ı değişmedi. İlk gerçek hesap denemesinde bulunan eksik UUID varsayılanı, uygulanmış dosya değiştirilmeden ayrı yerel migration ile giderildi.

Mevcut Supabase yardımcıları ve `config.toml` taslağı korundu; aktif yerel oturum zinciri bunları çağırmaz. C'nin 16 paket sürümü korunur; üç yeni paket [teknoloji kaydındadır](TEKNOLOJILER.md).

## Gerçek testlerin tekrarı

**D5'ten sonra:** testler ayrı Test ortamında çalışır; geliştirme hesabı ve verisi etkilenmez.

```powershell
.\scripts\local-test.ps1 -Suite TestAuth
```

Betiğin başında dolu ortam reddedilir; mevcut hesap/veri sıfırlanmaz. Gerçek Better Auth ile geçici hesaplar ve sıfır stoklu bir ürün oluşturur; Playwright/Edge ve gerçek DB rolleriyle kontrol eder, kendi fixture'larını temizler. DB kesintisi kontrolünde yerel DB bir kez durdurulur/başlatılır. Parola/token/trace/state kaydedilmez; temiz JSON/PNG çıktıları `test-results/faz-4/` altındadır. Kalıcı hesabı silmeniz gerekmez.

D3 `Test/Inspect` betikleri eski kapalı izin şemasını, eski `check:shell` ise giriş öncesi açık sayfaları varsayar. D4 kabulünde bunların yerine yukarıdaki güncel betik kullanılır. D3'ün 270 SQL kontrolü bu geçişten **önce** tekrar geçti. [T01–T02 kanıtı](dogrulama/faz-4/sonuclar.json), [devir](devir/faz-4.md).

D4'te Supabase/uzak HTTP, tüm tarayıcılar ve kapsamlı erişilebilirlik denetimi yapılmadı. Sonraki testlerin durumu [test planındadır](TEST_PLANI.md). E'de HTTPS/Secure çerez, uzak roller/oturum ve kritik akışlar yeniden sınanacak.

Kaynaklar (18 Aralık 2026): [Better Auth parola](https://better-auth.com/docs/authentication/email-password), [Next.js](https://better-auth.com/docs/integrations/next), [PostgreSQL](https://better-auth.com/docs/adapters/postgresql), [oturum süreleri](https://better-auth.com/docs/concepts/session-management), [güvenlik](https://better-auth.com/docs/reference/security).
