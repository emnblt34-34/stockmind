# D Faz 3 veri modeli ve kurulum

Bu belge [iş kurallarının](IS_KURALLARI.md) veritabanı karşılığını tanımlar. Yerel SQL dosyaları hazırdır; gerçek uygulama/test durumu [Faz 3 devrinde](devir/faz-3.md) tutulur. Dosyanın varlığı migration'ın sunucuda çalıştığı anlamına gelmez.

**Güncel yerel sonuç:** Kullanıcının önce yerelde çalışma isteğiyle PostgreSQL 17.12 kuruldu, migration temiz `stockmind_dev` veritabanına uygulandı ve 270 gerçek SQL kontrolü geçti. Yeniden başlatma ve migration geçmişi doğrulandı. [Yerel çalıştırma komutları](LOCAL_GELISTIRME.md), [gerçek metaveri](dogrulama/faz-3/local-database.json). Bulut bağlantısı ve Supabase Auth/HTTP doğrulaması ayrı olarak bekliyor.

## İlişkiler

**D4 ek sonucu:** Gerçek yerel Better Auth oturumları, iki kısıtlı DB rolü ve etkin yönetici kontrolü eklendi. İş tablolarında yazma hâlâ kapalı; üç tabloda yalnız izinli yönetici SELECT politikası vardır. `allowed_users` istemciye kapalıdır. Yerel kimlik nesneleri ortak migration'lardan ayrıdır; [oturum/rol ayrıntıları](D4_YEREL_OTURUM.md), [gerçek D4 devir](devir/faz-4.md). Aşağıdaki başlangıç izin açıklamaları D3'ün tarihsel durumudur.

**D5 ek sonucu:** `authenticated` rolü, yalnız etkin yönetici oturumunda kategori ekler, `name` alanını günceller ve ürünsüz kategoriyi siler. Ad ayrıca tek boşluk ve NFC kısıtından geçer. Ürün ve hareket yazma hâlâ kapalıdır; [D5 devir](devir/faz-5.md).

**D6 ek sonucu:** Aynı rol, yalnız etkin yönetici oturumunda ürün ekler ve bilgilerini, eşiklerini, arşiv durumunu günceller. `current_stock` yazma ve ürün silme izni yoktur. `stock_movements_product_active` tetikleyicisi arşivli ürüne hareketi reddeder. Hareket yazma hâlâ kapalıdır; [D6 devir](devir/faz-6.md).

**D7 ek sonucu:** Hareket ve bakiye yalnız `record_stock_movement` işleviyle, aynı işlemde yazılır. Tablolara doğrudan yazma izni verilmedi. İşlev `SECURITY DEFINER` çalışır, izni içeride denetler ve `search_path` değeri boştur; `EXECUTE` yalnız `authenticated` rolündedir. D7'de yalnız `opening` ve `in` açıldı; [D7 devir](devir/faz-7.md).

**D8 ek sonucu:** Aynı işlev `out` türünü de kaydeder. Stok, ürün satırı kilitliyken karşılaştırılır; yetersizse `stock_movements_stock_sufficient` hatası hareketi de geri alır. `products_stock_valid` kısıtı ikinci güvencedir. D8'de düzeltme türleri kapalıydı; [D8 devir](devir/faz-8.md).

**D9 ek sonucu:** Aynı işlev `adjustment_in` ve `adjustment_out` türlerini de kaydeder; gerekçesiz düzeltmeyi `stock_movements_adjustment_reason_required` kısıtı reddeder. Türün yönü tek yerde, `stock_movement_sign` işlevindedir. `list_movement_actors`, izin listesindeki hesapların e-postasını yalnız etkin yöneticiye verir; `auth.users` ve `allowed_users` istemciye kapalı kalır. Geçmişteki önceki/yeni stok saklanmaz; güncel stoktan sonraki hareketler çıkarılarak hesaplanır; [D9 devir](devir/faz-9.md).

**D10 ek sonucu:** `search_text`, aranan metni ve kaydı aynı sade biçime çevirir: küçük harf, Türkçe harflerin karşılığı. Kayıtlı adı değiştirmez ve veritabanının diline bağlı değildir. Yeni indeks eklenmedi: 5.000 ürün ve 20.000 hareketle ölçüldü, mevcut hareket indeksleri yeterli, denenen ürün indeksi ise yararsızdı; [D10 devir](devir/faz-10.md).

**D sonrası geliştirme:** [business_tools.sql](../supabase/migrations/20261228050000_business_tools.sql) tedarikçi, satın alma siparişi, çoklu hareket, sayım ve işletme bilgisini ekler. Çoklu işlemler tek transaction'da çalışır, ürünleri kimlik sırasıyla kilitler ve stoku yalnız `record_stock_movement` ile değiştirir. `stock_batches` istek kimliğini ve içeriğini tutar; istemciye kapalıdır. Sipariş tabloları istemciye yalnız okunur, işlevlerle değişir. [Geliştirme kaydı](devir/gelistirme-1.md).

```mermaid
erDiagram
    AUTH_USERS ||--o| ALLOWED_USERS : izin
    ALLOWED_USERS ||--o{ STOCK_MOVEMENTS : yapan
    CATEGORIES ||--o{ PRODUCTS : gruplar
    PRODUCTS ||--o{ STOCK_MOVEMENTS : gecmis
    SUPPLIERS ||--o{ PRODUCTS : saglar
    SUPPLIERS ||--o{ PURCHASE_ORDERS : alir
    PURCHASE_ORDERS ||--o{ PURCHASE_ORDER_LINES : icerir
    PRODUCTS ||--o{ PURCHASE_ORDER_LINES : istenir
    ALLOWED_USERS ||--o{ PURCHASE_ORDERS : hazirlayan
    ALLOWED_USERS ||--o{ STOCK_BATCHES : yapan
    INVOICES ||--o{ INVOICE_LINES : icerir
    PRODUCTS ||--o{ INVOICE_LINES : faturalanir
    ALLOWED_USERS ||--o{ INVOICES : kaydeden
```

| Tablo | Alanlar ve sorumluluk |
|---|---|
| `allowed_users` | `user_id`: Auth kullanıcısına FK ve PK; `is_active`, `created_at`. Kayıt olmak otomatik izin vermez. En fazla bir etkin yönetici; eski aktörler pasif satır olarak korunabilir. |
| `categories` | UUID `id`, `name`, `created_at`. Boş ad ve `lower(name)` karşılaştırmasına göre tekrar ad reddedilir. |
| `products` | UUID `id`, zorunlu `category_id`, benzersiz `sku`, `name`, `current_stock`, `minimum_stock`, `lead_time_days`, `safety_days`, `tracking_started_at`, `archived_at`, `created_at`. |
| `stock_movements` | UUID `id`, benzersiz UUID `request_id`, `product_id`, `created_by`, `movement_type`, `quantity`, `reason`, `occurred_at`, `created_at`. |
| `suppliers` | Benzersiz `name`; isteğe bağlı `contact`, `phone`, `email`, `note`. |
| `products` ek alanları | İsteğe bağlı `supplier_id`, benzersiz `barcode`, `shelf`, kuruş olarak `purchase_price` ve `sale_price`. |
| `purchase_orders` | `id`, sıra `number`, `supplier_id`, `status`, `expected_on`, `note`, `created_by` ve durum zamanları. |
| `purchase_order_lines` | `order_id` + `product_id` anahtarı, `quantity`, `received_quantity`, `unit_price`. |
| `invoices`, `invoice_lines` | Tür, numara, firma/müşteri, gün, stok etkisi, iptal zamanı; satırda adet, KDV hariç kuruş ve KDV oranı. Yalnız `save_invoice` ve `cancel_invoice` ile değişir ([migration](../supabase/migrations/20261229000000_invoices.sql)). |
| `stock_batches` | `request_id`, `kind`, `content`, `created_by`. Tekrar gönderimi tanır. |
| `business_settings` | Tek satır: işletme adı, telefon, adres. |

Tüm FK'ler `ON DELETE RESTRICT` kullanır. Ürünü olan kategori, hareketi olan ürün/izin satırı ve izin listesine bağlı Auth kullanıcısı silinemez. Hareket geçmişi `UPDATE`, `DELETE` ve `TRUNCATE` trigger'ıyla korunur. İzinli hesabı devre dışı bırakmak geçmişteki aktörü silmez.

## Alan kararları

- **SKU:** DB kanonik değer bekler: 1–64 ASCII karakter; ilk karakter büyük harf/rakam, kalanlar büyük harf/rakam/`.`/`_`/`-`. D6 sunucusu önce dış boşlukları kaldırıp ASCII büyük harfe dönüştürür. DB ham küçük harf/boşluklu değeri reddeder; kanonik tekrar unique kısıtına takılır. SKU arşivlemeden sonra da yeniden kullanılamaz.
- **Kategori adı:** dış boşluk içermez; 1–100 karakter. `lower(name)` benzersizdir. Ürün adı 1–200 karakterdir. Türkçe adlara izin verilir. Yerel DB'de ICU `tr-TR` ve Türkçe I/İ/Ö/Ü/Ç/Ğ/Ş dönüşümü doğrulandı. D5 sunucu normalleştirmesi buna uymalı; bulutun gerçek locale davranışı geçişte ayrıca karşılaştırılmalıdır.
- **Adet ve gün:** `numeric` + tamlık/aralık CHECK kullanılır. Ölçek tanımlanmaması 1.5'in sütun dönüşümüyle yuvarlanıp kabul edilmesini önler. Bakiye/eşik/günler 0–2.147.483.647; hareket miktarı 1–2.147.483.647. `NaN` ve sonsuz değerler de aralık dışında kalır. Uygulamada sınırlar doğrulandıktan sonra güvenli JS tamsayısı olarak kullanılabilir.
- **Para:** Bu fazda zorunlu olmayan maliyet/para alanı eklenmedi. Stok adedi para veya gelir anlamına gelmez.
- **Zaman:** `timestamptz` gerçek zaman noktasını saklar; görüntüleme ve iş günü hesabı `Europe/Istanbul` kullanır. Oluşturulma/izleme/hareket zamanları sonlu olmalıdır. İzleme başlangıcı oluşturulmadan sonra, hareket zamanı kaydedilmeden sonra olamaz. İzleme başlangıcı açık alan olarak tutulur; ilk çıkıştan hesaplanmaz.
- **Arşiv:** `archived_at IS NULL` etkin üründür. Arşiv zamanı oluşturulmadan önce olamaz. Hareketli ürün silinmez. Arşivli ürüne yeni hareketin engellenmesi D7–D9 atomik işleminde denetlenecek; bu fazda hiçbir istemci hareket yazamaz.
- **Türler:** `opening` açılış, `in` giriş, `out` normal çıkış, `adjustment_in` düzeltme girişi, `adjustment_out` düzeltme çıkışı. Miktar her türde pozitiftir. Düzeltmelerde 1–1000 karakterlik boş olmayan gerekçe zorunludur. Ürün başına en fazla bir açılış vardır. Analiz yalnız `out` tüketimini sayar.
- **Tekrar gönderim:** `request_id` bütün hareket tablosunda unique. Bu yalnız ikinci kaydı engeller. Aynı içerik için eski sonucu döndürme, farklı içerikte çakışma hatası ve stok atomikliği D7–D9 işidir; bu fazda tamamlandı sayılmaz.
- **Bakiye:** Yeni ürün sıfırla başlar. Hareketlerden kopuk seed yoktur. D3 hiçbir stok RPC'si sunmaz. Gelecekte bakiye/hareket aynı transaction ve ürün kilidiyle değişecek; D4/D6 erişim açarken `current_stock` için genel `UPDATE` izni verilmemelidir. CHECK tek başına bakiye = hareket toplamı veya eş zamanlılık garantisi değildir.

## Başlangıç erişimi ve indeksler

Dört tabloda RLS açıktır; erişim politikası yoktur. `PUBLIC`, `anon`, `authenticated` ve `service_role` tablo yetkileri açıkça kaldırılır. Tek trigger işlevi `SECURITY INVOKER` ve boş `search_path` kullanır; aynı rollerden `EXECUTE` kaldırılır. UUID varsayılanları nedeniyle sequence yetkisi gerekmez. Başka uygulama/extension nesneleri ve proje genelindeki varsayılan izinler bu migration ile değiştirilmez; yeni migration'lar kendi izinlerini açıkça tanımlamalıdır.

Postgres/sahip/BYPASSRLS yetkili yönetim bağlantısı son kullanıcı yetki kanıtı sayılmaz. SQL kontrolü ayrı rollere gerçekten geçerek izin reddini dener; ayrıca geçici `SELECT` grant'iyle, RLS'nin tek başına satırları gizlediğini kontrol eder ve grant'i geri alır. D4 izinli/izinsiz oturum senaryolarını ayrıca uygular.

PK/unique indekslere ek olarak ürün kategori FK'si; etkin ürün ad/id sırası; hareket ürün/tarih/id, genel tarih/id ve aktör FK indeksleri vardır. Aynı zamanlı kayıtların sıralaması UUID ile kararlı olur. Tek açılış ve tek etkin yönetici kısmi unique indekslerle korunur. Gereksiz servis, ORM veya uygulama bağımlılığı eklenmez.

## Tekrar kurulabilir yerel migration

[local-db.ps1](../scripts/local-db.ps1) ile Start, Migrate, Test, TestAnonymous ve Inspect adımları gerçek yerel DB'de çalıştırıldı. Migration ve SHA-256 kaydı aynı transaction'da `stockmind_local.migrations` içine yazılır. Tekrar çağrı aynı kaydı atlar; değiştirilmiş uygulanmış dosyada durur. Yerel bootstrap yalnız FK/test için minimal Auth tablosu oluşturur; Supabase giriş/oturum hizmeti sağlamaz. [Ayrıntılı kurulum ve sınırlar](LOCAL_GELISTIRME.md).

Kaynak: [initial_inventory.sql](../supabase/migrations/20261218000000_initial_inventory.sql). Dosya mevcut olmayan iş tablolarına tek transaction içinde uygulanır. `IF NOT EXISTS` ile farklı bir eski şema gizlenmez. Tekrar kurulabilirlik, temiz geliştirme ortamını aynı migration geçmişinden kurmak demektir; aynı `CREATE TABLE` dosyasını kurulu ortama tekrar çalıştırmak değildir.

## Buluta geçişte ayrıca yapılacaklar

Bu adımlar E aşamasına aittir. D Faz 3 yerelde tamamlandı. Aşağıdaki komutlar Faz 3 hazırlığındaki örneklerdir. E'de hedef ile güncel migration ve test dosyalarının uyumunu yeniden kontrol et. Yerel kimlik ve test kurulumu hedefe taşınmaz.

1. Supabase eklentisini bağla veya kullanıcı terminalinde C'deki **CLI 3.5.0** ile giriş yap. Sürüm yükseltilmez. Token/şifre/kod Git'e veya sohbete yazılmaz.
2. Proje listesinde **ulebuqbhambulpkmewkg** referansını, görünen adı/bölgeyi ve geliştirme amacını doğrula. Yeni proje/ücretli dal oluşturma. C'deki **17.12 / 170012** sürümüyle gerçek sorguyu karşılaştır; fark varsa kaydet ve sessizce kabul etme.
3. [phase3-preflight.sql](../supabase/verification/phase3-preflight.sql) salt okunur sorgularını çalıştır. Mevcut tabloları, RLS/politika/grant'leri, fonksiyon izinlerini, default ACL'leri ve Auth trigger'larını incele. Migration geçmişini araçtan ayrıca listele. İş nesnesi zaten varsa dur; `db reset`, `DROP`, geçmiş onarma veya veri silme ile aşma.
4. Uzak geçmişe göre bekleyen ortak migration dosyalarını ve sıralarını incele. Yalnız doğrulanmış planı uygula ve uzak kayıtları dosyalarla karşılaştır. MCP kullanılırsa `apply_migration`, CLI kullanılırsa `db push` migration geçmişini yönetir. Sıradan `execute_sql` ile dosyayı çalıştırıp geçmiş kaydı varmış gibi davranma.
5. Boş geliştirme iş tablolarında [phase3-schema.sql](../supabase/tests/phase3-schema.sql) kontrollerini ilgili şema sürümüyle eşleştir. Sonraki fazlarda değişen izin ve politikaları güncel testlerle doğrula. Sonuçları kaydet; transaction'ın geri alındığını ve iş tablolarının hâlâ boş olduğunu doğrula. Hata olursa bağlantıda açık transaction bırakma.
6. Gerçek yayımlanabilir anahtarla [anonim API kontrolünü](../scripts/check-db-anon.mjs) çalıştır. Sonucu ve gizli bilgi içermeyen SQL kanıtını E aşamasının devir kaydına bağla. D3 yerel kabul kayıtlarını koru.

CLI 3.5.0 yerel `--help` çıktısında `db query` ve `db push` için uzak hedef bayrağı **`--remote`** olarak doğrulandı. Aşağıdaki komutlar erişim sağlandıktan ve hedef incelendikten sonra kullanılır; henüz çalışmış sayılmaz:

```powershell
. .\scripts\use-node.ps1
npx --yes supabase@3.5.0 projects list --output json
npx --yes supabase@3.5.0 db query --remote=ulebuqbhambulpkmewkg --read-only --file supabase/verification/phase3-preflight.sql
npx --yes supabase@3.5.0 db push --remote=ulebuqbhambulpkmewkg --skip-vault --dry-run
# Yalnız incelenen planın uygulanması:
npx --yes supabase@3.5.0 db push --remote=ulebuqbhambulpkmewkg --skip-vault
node --env-file-if-exists=.env.local scripts/check-db-anon.mjs
```

`psql` alternatifi: güvenli ortamdan yapılandırılmış geliştirme bağlantısında `psql -X --set=ON_ERROR_STOP=1 --file=supabase/tests/phase3-schema.sql`. Bağlantı parolası komut satırına eklenmez. SQL kontrolleri pgTAP veya ek DB extension'ı gerektirmez. Auth fixture'larının kimlikleri rastgele, e-postaları `example.invalid` alanındadır; parola oluşturulmaz, bütün fixture ve geçici grant'ler `ROLLBACK` olur. Test yalnız boş iş tablolarında çalışır. Bu fixture, stok RPC'sinin uygulandığı veya atomikliğinin test edildiği anlamına gelmez.

## Kaynaklar ve sınır

[Supabase migration rehberi](https://supabase.com/docs/guides/deployment/database-migrations), [RLS ve yetkiler](https://supabase.com/docs/guides/database/postgres/row-level-security), [işlev güvenliği](https://supabase.com/docs/guides/database/functions), [PostgreSQL 17 numeric türleri](https://www.postgresql.org/docs/17/datatype-numeric.html) 18 Aralık 2026'da incelendi. Doküman/sözdizimi incelemesi gerçek DB testi yerine geçmez. Oturum, giriş ekranı, kategori/ürün ekranlarının işlevleri, stok RPC'leri ve analiz bu fazda uygulanmaz.
