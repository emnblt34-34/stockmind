# D Faz 15 devir kaydı

- Ana aşama: **D — TAMAMLANDI, yalnız yerel kapsam**. E ve F başlamadı; proje veya final bitmiş değildir.
- D faz numarası: **15 — TAMAMLANDI, gerçek yerel kapsam**.
- Tarih: 28 Aralık 2026, Europe/Istanbul.
- Danışman değerlendirmesi: **INCELENMEDI**; öğrenci cevabı bekleniyor.
- Araç/model: Claude Code (Claude Opus 5.6); kullanıcının isteğiyle ana sohbetten başlatılan ayrı yardımcı ajan. PowerShell, Git Bash, Python, Node/npm, PostgreSQL 17.12, Playwright/Edge, Vitest, Biome, TypeScript, Git.

## Bulunan ve düzeltilen hatalar

| Sorun | Düzeltme |
|---|---|
| **Kesintide çift kayıt riski.** Yanıtı kaybolan bir hareket için sayfa “yeniden kaydedin” diyor. Veritabanı o anda kapalıysa ikinci deneme giriş sayfasına atıyor, form ve işlem kimliği kayboluyordu. Hareketi baştan yazan kişi onu iki kez kaydedebilirdi. | Hizmete ulaşılamadığında hareket, ürün, arşiv ve kategori formları sayfada kalır. Aynı kimlikle yeniden gönderim ikinci kez eklenmez. Oturumsuz ve izinsiz istek eskisi gibi reddedilir. |
| Bir işlem sürerken PostgreSQL kapanınca sunucuda yakalanmamış hata (`uncaughtException`) oluşuyordu. | Bağlantı kopması işlemin içinde ele alınıyor, bozuk bağlantı havuza dönmüyor. |
| Next.js, geliştirme ve derleme sırasında üreticisine kullanım bildirimi gönderiyordu. | `use-node.ps1` bildirimi kapatır. |
| `local-db.ps1 -Action TestAnonymous`, Türkçe Windows'ta erişim reddedildiği halde hata veriyordu. | Kontrol, satıra bölünen mesajı da tanıyor. |
| Belgelerde eskimiş cümleler ve artık çalışmayan `-Action Test` adımı vardı. | Kurulum, oturum, test ve öğretmen kriteri belgeleri düzeltildi; internetin ne zaman gerektiği yazıldı. |

İlk iki hata düzeltmeden önce yeni testle tekrarlandı. Yeni paket veya migration yok. Geliştirme veritabanındaki 8 ortak migration güncel; iş tabloları ve hesap listesi boş.

## T20: uçtan uca akış

Gerçek tarayıcı, gerçek PostgreSQL. Beklenen sayılar elle hesaplandı; ürün listesi, ürün sayfası, hareket formu, geçmiş, panel, analiz ve üç CSV aynı sayıları verdi.

| Adım | Fare stoğu | Kablo stoğu |
|---|---|---|
| Fare: açılış 100, giriş 20, çıkış 45. Kablo: giriş 8, çıkış 3 | 75 | 5 |
| **Uygulama ve PostgreSQL durduruldu, belgelenen adımlarla açıldı** | 75 | 5 |
| Durdurmadan önce doldurulmuş form kaydedildi: çıkış 45 | 30 | 5 |
| 31 adet çıkış ve gerekçesiz düzeltme reddedildi; gerekçeli düzeltme −2 | 28 | 5 |
| Hareketler 10 gün geriye alındı, bugün çıkış 13 | 15 | 5 |

- **Yeniden başlatma:** Bütün kayıtların, hesabın ve oturumların özeti (SHA-256) önce ve sonra aynı. Yeniden giriş gerekmedi.
- **Panel, son 30 gün:** giriş 28, çıkış 106, toplam stok 20. **Öneri:** Fare 90 ÷ 30 = günde 3, yeterlilik 5 gün, sipariş 15; Kablo sipariş 0.
- **Sentetik kısım:** 30 günlük geçmiş için ekrandan girilen hareketlerin yalnız tarihleri test yöneticisiyle geriye alındı.

[Panel](../dogrulama/faz-15/panel.png), [analiz](../dogrulama/faz-15/analiz.png), [hareketler](../dogrulama/faz-15/hareketler.png).

## Gerçek doğrulama

On paket son kodla tek koşuda çalıştı: **232 kontrol geçti**, 5 dakika 31 saniye.

| Paket | Kontrol | | Paket | Kontrol |
|---|---|---|---|---|
| [Giriş](../dogrulama/faz-15/giris-sonuclar.json) | 25 | | [Panel](../dogrulama/faz-15/panel-sonuclar.json) | 18 |
| [Kategori](../dogrulama/faz-15/kategori-sonuclar.json) | 18 | | [Analiz](../dogrulama/faz-15/analiz-sonuclar.json) | 20 |
| [Ürün](../dogrulama/faz-15/urun-sonuclar.json) | 24 | | [Rapor](../dogrulama/faz-15/rapor-sonuclar.json) | 20 |
| [Hareket](../dogrulama/faz-15/hareket-sonuclar.json) | 55 | | [Kullanılabilirlik](../dogrulama/faz-15/kullanilabilirlik-sonuclar.json) | 16 |
| [Liste](../dogrulama/faz-15/liste-sonuclar.json) | 19 | | [Bütünleşik (yeni)](../dogrulama/faz-15/butunlesik-sonuclar.json) | 17 |

Ayrıca 178 birim testi, lint, typecheck, build ve `check:versions` geçti. Yeni paketin T20 dışında denedikleri:

- **Kayıt sırasında zorla kapatma:** PostgreSQL süreci öldürüldü. Yarım hareket kalmadı; aynı form açılıştan sonra bir kez kaydedildi.
- **Oturum düşünce form:** Dört form ve CSV reddedildi, hiçbir kayıt değişmedi.
- **400 karışık değişiklik, aynı anda 16:** Beş hareket türü, arşivleme, ürün düzenleme ve tekrar istekleri; üçte biri uygulama üzerinden. 112 hareket kaydedildi, 186 istek kurallara takılıp reddedildi, 15 tekrar etkisiz kaldı. Bütün ürünlerde stok, hareketlerin toplamına eşit kaldı ve eksiye düşmedi. Bu sırada okunan 20 rapor kendi içinde tutarlıydı.
- **Supabase'siz çalışma:** Supabase ayarı yok. Derlenmiş uygulama yalnız `127.0.0.1` adresine bağlandı ([bağlantı kaydı](../dogrulama/faz-15/dis-baglantilar.json)).
- **Sıfırdan kurulum:** Yeni ve geçici bir klasörde Node, paketler, PostgreSQL ve boş veritabanı indirilip kuruldu; 17 kontrol geçti ([kanıt](../dogrulama/faz-15/sifirdan-kurulum-sonuclar.json)), indirmelerle 3 dakika 46 saniye. Var olan Test kümesine dokunulmadı.

T01–T27'nin kanıt eşlemesi: [test planı](../TEST_PLANI.md). T22 ve T23 yapılmadı.

## 15 fazın kayıt kontrolü

15 devir kaydı, `roadmap/` durumları, ROADMAP, DURUM ve Git geçmişi karşılaştırıldı. Faz 1–14'ün içerik commit'leri ve dosya sayıları doğru; hepsi `origin/main` içinde.

Düzeltilen tutarsızlıklar: `HOCA_KRITERLERI.md` D için “başlamadı”, `AI_KULLANIMI.md` tasarım ve testler için “yapılmadı”, `00_BASLA.md` “uygulama geliştirilmedi” diyordu. Eski devir kayıtları değiştirilmedi.

**Öğretmene açıkça söylenmeli:** Şablon her faz için ayrı AI sohbeti istiyor. Faz 1–10 böyle yürütüldü. Faz 11–15, kullanıcının isteğiyle tek ana sohbetten başlatılan ayrı yardımcı ajanlarla yapıldı. Bunun şartı karşılayıp karşılamadığına öğretmen karar verir.

## E aşamasına devir

### Kimlik eşlemesi

| Yerelde | Supabase'de |
|---|---|
| Better Auth: `stockmind_auth."user"`, `account`, `session` | Supabase Auth: `auth.users`, `auth.sessions` |
| `auth.users` (yalnız `id`, `aud`, `role`, `email`) | Gerçek `auth.users`; elle oluşturulmaz |
| `auth.jwt()` ve `auth.uid()`: oturum token'ını tablodan okur | Supabase'in kendi işlevleri; doğrulanmış JWT'den okur |
| `allowed_users.user_id` | Yeni Auth kullanıcısının UUID'si; [allow-user.sql](../../supabase/admin/allow-user.sql) |
| `stock_movements.created_by` → `allowed_users.user_id` | Aynı FK. Yerel UUID Supabase'de yoktur |

Yerel hesap, parola ve test verisi taşınmaz. Gerçek yerel veri taşınacaksa yerel UUID → Supabase UUID eşlemesi hareketler **eklenirken** yapılmalıdır: geçmiş sonradan değiştirilemez.

Uygulamada değişecek yerler: `src/lib/local/*`, `src/lib/auth/server.ts`, `src/lib/db/pools.ts`, `src/lib/db/admin-transaction.ts` ve `src/app/giris/actions.ts`. İş kuralları ve SQL sorguları aynı kalabilir. `src/lib/supabase/*` kullanılmayan taslaktır. E'nin ilk teknik kararı: mevcut `pg` sorgularını doğrulanmış JWT bağlamıyla sürdürmek veya Supabase Data API'ye geçmek.

### Buluta gitmeyen dosyalar

`supabase/local/` içindeki dört SQL dosyası (`bootstrap`, `phase4-auth-contract`, `phase4-identity`, `phase4-identity-defaults`), `scripts/local-*`, `scripts/lib/*`, `use-postgres.ps1` ve bütün `check-*` kabul paketleri. İstisna: `check-db-anon.mjs` uzak hedef içindir. `phase3-schema.sql` yalnız ilk migration'ın kapalı izinlerini sınar; güncel şemada hata verir. `stockmind_app` rolü de yalnız yereldedir.

### Ortak migration'lar, bu sırayla

1. `20261218000000_initial_inventory.sql`
2. `20261218010000_admin_access.sql`
3. `20261225000000_category_management.sql`
4. `20261228000000_product_management.sql`
5. `20261228010000_stock_receipts.sql`
6. `20261228020000_stock_issues.sql`
7. `20261228030000_stock_corrections.sql`
8. `20261228040000_list_search.sql`

Hepsi yerelde uygulandı ve değiştirilmemelidir. Supabase'de hiçbiri denenmedi.

### Build uyarısı

`src/lib/local/config.ts`, ayar dosyasını `%LOCALAPPDATA%` altından okuduğu için Next “whole project traced” uyarısı veriyor; build başarılı. Vercel'de bu dizin yoktur ve uygulama açılmaz. Dosya uzak yapılandırmayla değiştirilmeli; eksik ayarda yerel oturuma dönülmemelidir.

### Uzakta tekrarlanacaklar

- T01–T02, anonim HTTP, T07–T09 ve T11; ayrıca T22.
- RLS, tablo ve işlev izinleri. Data API, `authenticated` rolüne açık tabloları ve `record_stock_movement` işlevini HTTP'den de sunar.
- `is_allowed_admin()` için gerçek `auth.sessions` okuma izni; çıkış ve izin kaldırma sonrası ret.
- Dil ayarı: kategori adında `lower(name)` ve listelerdeki ada göre sıra yerelde `tr-TR` iledir.
- Secure çerez, HTTPS ve gerçek adres; bağlantı havuzunda 5 saniyelik sorgu sınırı.
- Hız: panel, 5.000 ürünlük hareket sayfası, 50.000 satırlık rapor.

### E'den önce kullanıcıdan gerekenler

1. **Başlatma kararı:** Supabase işini 18 Aralık'ta siz ertelemiştiniz.
2. **Supabase erişimi:** `ulebuqbhambulpkmewkg` projesine giriş. Ücretsiz proje kullanılmadığı için duraklatılmış olabilir. Parola ve token sohbete yazılmaz.
3. **Vercel hesabı** ve GitHub bağlantısı.
4. **Ücret kararı:** Yalnız ücretsiz plan mı? Geliştirme ve demo için ayrı proje açılacak mı?
5. **Yönetici e-postası ve parolası:** Hesabı siz oluşturursunuz.
6. **Veri:** Yerele girilecek gerçek kayıt taşınacak mı? Şu an yerel veritabanı boş.
7. **Öğretmene sorulacaklar:** Platform alt alan adı yeterli mi; Faz 11–15'in yürütülme biçimi kabul mü? Künye bilgileri de eksik.

## Kalan sınırlar

- Testleri kodu yazan yapay zekâ hazırladı; bağımsız inceleme yapılmadı.
- `CreateAdmin` komutunun gizli parola penceresi otomatik denenmedi; arkasındaki hesap kurma adımı denendi.
- Bilgisayarın kendisi yeniden başlatılmadı. Yazı tipi önbelleği boşken build internet ister.
- Ekran okuyucu, gerçek telefon ve Edge dışındaki tarayıcılar denenmedi. 5.000 üründe hareket sayfası 2,2 MB kalır.
- Kesinti sırasında başka sayfaya geçilirse yazılan form kaybolur; geçmiş kontrol edilmelidir.
- Kalıcı yönetici hesabı henüz yok; kullanıcı kuracak.

## Git kaydı

Başlangıç: `3f7fb0c`, main, temiz çalışma ağacı. İçerik commit'i: `3ce85fecc75f420ba0950ca6c3339dd33216c2c8`; 37 dosya `origin/main` dalına gönderildi, uzak kimlik eşleşti. Bu satır ayrı kapanış commit'iyle yazıldı.

## Anlama sorusu ve sonraki iş

**En önemli stok doğruluğu kuralı nedir ve hangi kontrol onu doğruluyor?** Öğrenci cevabı bekleniyor.

Sonraki iş yalnız ayrı bir çalışmada [E aşaması komutudur](../../prompts/asama-E-baslat.txt).
