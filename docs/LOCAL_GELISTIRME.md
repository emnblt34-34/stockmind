# Yerelde geliştirme

18 Aralık 2026 kullanıcı kararı: önce uygulama yerelde çalışacak; bulut sunucusu ve Supabase hesap bağlantısı sonraya bırakıldı. D'nin 15 fazı gerçek yerel PostgreSQL ile yürütüldü; güncel sonuç [DURUM.md](../DURUM.md) içindedir. İnternete yayın yapılmadı.

**Güncel D4 rehberi:** [Yerel oturum ve erişim](D4_YEREL_OTURUM.md). `local-auth.ps1 -Action Setup` kimlik şemasını/kısıtlı rolleri kurar; `-Action CreateAdmin` kullanıcının gizli parola girişiyle kalıcı hesabını oluşturur. Kullanıcı kalıcı hesabını kendisi kurdu. Kategori, ürün, stok, panel, analiz ve CSV sonraki fazlarda eklendi.

## Geliştirme ve test ortamları (D5)

| Ortam | PostgreSQL | Uygulama | Kullanım |
|---|---|---|---|
| Geliştirme | `127.0.0.1:54329` | http://127.0.0.1:3000 | Kalıcı hesabınız ve verileriniz |
| Test | `127.0.0.1:54330` | http://127.0.0.1:3100 | Yalnız `.\scripts\local-test.ps1`; geçici veriler silinir |

Test ortamı ilk çalıştırmada kendiliğinden kurulur ve iş bitince durur. Verileri `%LOCALAPPDATA%\StockMind\postgresql-17.12-test`, ayarları `auth-test` içindedir. PostgreSQL, başlatan terminal kapansa da çalışmayı sürdürür; durdurmak için `local-db.ps1 -Action Stop` kullanın.

**Bilgisayar yeniden açıldığında** aşağıdaki “Başlatma ve kontrol” komutları yeterlidir. Kayıtlar korunur; oturum, sekiz saatlik süresi dolmadıysa açık kalır. D15'te uygulama ve PostgreSQL durdurulup bu adımlarla yeniden başlatıldı; PostgreSQL ayrıca bir kayıt sırasında zorla kapatıldı. Kayıtlar korundu, yarım hareket kalmadı ([D15 devri](devir/faz-15.md)). Kesinti sırasında “İşlemin sonucu doğrulanamadı” görürseniz sayfayı kapatmayın; bağlantı gelince aynı formu yeniden kaydedin. Hareket ikinci kez eklenmez.

## Faz 3'te doğrulanan temel ortam (tarihsel)

| Bileşen | Adres / gerçek durum |
|---|---|
| Next.js | http://127.0.0.1:3000 — dört önizleme sayfası açık; 16 ekran/boyut kontrolü geçti |
| PostgreSQL | `127.0.0.1:54329`, DB `stockmind_dev`, sürüm **17.12 / 170012** |
| Dil / zaman | UTF-8, ICU `tr-TR`, Europe/Istanbul; Türkçe büyük/küçük harf kontrolü geçti |
| Migration | `20261218000000_initial_inventory.sql` uygulandı; tekrar çağrıda aynı SHA-256 ile atlandı |
| DB kontrolleri | **270** SQL kontrolü geçti; beş veri tablosu rollback sonrasında boş |
| Erişim | İş tablolarında RLS açık, politika yok; anon/authenticated/service_role tablo/işlev yetkileri kapalı. Parolasız TCP bağlantısı reddedildi. |

Bu tablo yalnız D3 kapanışını gösterir. Sonraki fazlar giriş, kategori, ürün, stok, analiz ve rapor işlerini ekledi. Güncel roller ve oturum davranışı [D4 rehberindedir](D4_YEREL_OTURUM.md).

## Başlatma ve kontrol

Proje kökünde PowerShell:

```powershell
. .\scripts\use-node.ps1
.\scripts\local-db.ps1 -Action Start
.\scripts\local-auth.ps1 -Action Setup
npm run dev
```

3000 portundaki mevcut StockMind sunucusu açıksa yeniden `npm run dev` başlatmak gerekmez. Uygulama [yerel adresten](http://127.0.0.1:3000) açılır. Yeni bilgisayarda Node bağımlılıkları için mevcut kilitle `npm ci` gerekir. Supabase hesabı gerekmez.

**İnternet ne zaman gerekir?**

- İlk kurulum: Node ve PostgreSQL arşivleri ile `npm ci` paketleri indirilir.
- `npm run build`: yazı tipleri Google'dan alınır. Önbellek boşken internet yoksa build hata verir.
- `npm run dev`: yazı tipleri ilk açılışta indirilir. İnternet yoksa sayfa yine açılır.
- Derlenmiş uygulama (`npm run start`) dışarıya bağlantı açmaz. Next.js'in kullanım bildirimi `use-node.ps1` ile kapatılır.

```powershell
.\scripts\local-db.ps1 -Action TestAnonymous
.\scripts\local-db.ps1 -Action Inspect
.\scripts\local-db.ps1 -Action Status
.\scripts\local-db.ps1 -Action Stop
```

Güncel kabul testleri `.\scripts\local-test.ps1` ile çalışır. `local-db.ps1 -Action Test` yalnız D3 şemasının tarihsel kontrolüdür: sonraki migration'lar uygulanınca hata verir ve hiçbir şeyi değiştirmez. `TestAnonymous`, parola ve pgpass dosyası kullanmadan gerçek yerel TCP bağlantısının reddini dener. `Inspect`, sır ve kullanıcı verisi içermeyen metaveriyi kaydeder. Çıktılar Git dışında `test-results/faz-3/` altındadır; incelenmiş bu çalışmanın kanıtları [Faz 3 doğrulama dizinindedir](dogrulama/faz-3/sonuclar.json).

DB durdurulup yeniden başlatıldı; migration geçmişi korundu ve yeniden `Migrate` çağrısı uygulanmış dosyayı doğru biçimde atladı. Var olan migration'ın içeriği değişirse SHA-256 uyuşmazlığıyla durur; yeni değişiklik yeni migration olmalıdır. Bootstrap/iş şeması ve migration kaydı transaction'larla kurulur.

Depodaki mevcut `.gitattributes` metinlerde LF satır sonunu ve PDF'lerde binary davranışını korur; Windows Git'in CRLF dönüşümü migration hash'ini değiştirmez.

**Günlük kullanım ve sunum:** Derlenmiş sürümü açın; daha hızlıdır ve geliştirme uyarılarını göstermez. Kod değiştiyse önce uygulamayı durdurup `npm run build` çalıştırın.

```powershell
npm run start
```

**Örnek veri:** Sunum için yapay ürün, tedarikçi, sipariş ve 44 günlük yapay hareket yükler:

```powershell
.\scripts\local-auth.ps1 -Action Demo
```

Önce yönetici hesabı kurulmuş olmalıdır. Var olan kayıtları değiştirmez ve ikinci kez çalışmaz. Hareketler silinemediği için gerçek veri girilecek veritabanında kullanmayın veya önce yedek alın. Sunumda bunun gerçek satış olmadığı söylenmelidir.

## Dosyalar ve kimlik bilgileri

- [use-postgres.ps1](../scripts/use-postgres.ps1): resmî EDB ZIP'inin SHA-256 değerini doğrular; yalnız `bin`, `lib`, `share` dosyalarını kullanıcı araç klasörüne çıkarır. Sürüm 17.12; EDB Windows paket revizyonu 4'tür. Windows servisi veya sistem PATH değişikliği yoktur.
- [local-db.ps1](../scripts/local-db.ps1): yalnız loopback adresinde 54329 portu, işaretlenmiş `stockmind_dev` ortamı ve beklenen 17.12 sürümüyle çalışır. Var olan işaretsiz DB'ye migration uygulamaz; veri silme/reset komutu içermez.
- Araçlar `%LOCALAPPDATA%\StockMind\tools\postgresql-17.12-4`; veriler `%LOCALAPPDATA%\StockMind\postgresql-17.12\data` içindedir. Git deposunun dışındadır.
- Yönetim parolası rastgele üretilir; kullanıcıya özel dizin izinleri ve Windows DPAPI ile korunmuş `admin.clixml` kullanılır. Parola sohbete, Git'e, komut argümanına veya uygulama ortamına yazılmaz. initdb için kısa süreli parola dosyası işlem sonunda kaldırıldı. Sunucu `scram-sha-256` kullanır; `trust` kapalıdır.
- Bu yönetim hesabı uygulama kullanıcısı değildir. D4 ve sonraki veri erişimi bu admin parolası veya bypass rolüyle kullanıcıya açılmamalıdır.

## Faz 3 Auth sınırının tarihsel kaydı ve buluta geçiş

[local/bootstrap.sql](../supabase/local/bootstrap.sql), gerçek PostgreSQL rollerini ve migration'ın FK'si için minimal `auth.users(id, aud, role, email)` sözleşmesini oluşturur. **Bu bir Supabase Auth hizmeti değildir:** parola girişi, JWT üretimi, oturum veya PostgREST sağlamaz. Gerçek kullanıcı hesabı/öğrenci bilgisi eklenmedi. D4 erişim akışı ayrıca uygulanıp doğrulanmalıdır.

Yerel bootstrap migration dizininin dışında tutulur; buluta uygulanmaz. İş tablolarını oluşturan migration değişmeden korundu. Yerel migration geçmişi `stockmind_local.migrations` içindedir; Supabase'in uzak migration kaydı gibi sunulmaz. Uygulamaya Docker, ORM veya yeni npm paketi eklenmedi.

Buluta geçerken gerçek Supabase proje referansı/adı/bölgesi/sürümü, mevcut şema, gerçek Auth yapısı, tablo/işlev izinleri, locale davranışı ve anonim HTTP erişimi ayrıca doğrulanacak. Yereldeki 270 kontrol buluttaki sonucu garanti etmez. Özellikle kategori `lower(name)` karşılaştırmasının Türkçe locale davranışı hedefte karşılaştırılmalıdır. [Supabase hazırlık kaydı](SUPABASE_HAZIRLIK.md).

Kaynaklar: [PostgreSQL Windows dağıtımı](https://www.postgresql.org/download/windows/), [EDB ZIP ve checksum](https://www.enterprisedb.com/download-postgresql-binaries), [initdb/ICU ve kimlik doğrulama](https://www.postgresql.org/docs/17/app-initdb.html). 18 Aralık 2026'da incelendi.
