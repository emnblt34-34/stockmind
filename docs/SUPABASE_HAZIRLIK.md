# Supabase geliştirme ortamı hazırlığı

Güncelleme: 18 Aralık 2026. Kullanıcı önce yerelde çalışmayı istedi. D Faz 3 migration'ı **yerel PostgreSQL 17.12** üzerinde uygulandı ve 270 SQL kontrolü geçti. Bulut Supabase projesine uygulanmadı. C'nin 8 Aralık panel kanıtı aşağıda korunur.

## Güncel yerel geliştirme kararı

Yerel adres `127.0.0.1:54329/stockmind_dev`; gerçek sürüm 17.12 / 170012, ICU tr-TR, SCRAM kimlik doğrulaması. Şema, izinler, RLS ve geri alınan fixture'lar gerçek DB'de doğrulandı. [Kurulum/çalıştırma](LOCAL_GELISTIRME.md), [kanıt](dogrulama/faz-3/local-database.json). Yerel `auth.users` yalnız FK/test sözleşmesidir; Supabase Auth hizmeti/JWT/HTTP API kurulmuş sayılmaz. Kullanıcının bulut ertelemesi yerel Faz 3'ü artık bloke etmez. Uzak proje adı/bölge/güncel sürüm/izin ve HTTP denetimi buluta geçişte yapılacaktır.

## Önceki bulut bağlantısı denemeleri — tarihsel kayıt

**Son karar (18 Aralık 2026): Kullanıcı “supabase şimdlik iptal ediyoruz” diyerek çalışmayı erteledi.** Supabase CLI'nin kendi akışıyla Chrome açıldı ve görünür giriş terminali de başlatıldı; başarılı CLI bağlantısı doğrulanmadan kullanıcı durdurdu. Açılan giriş süreci ve yardımcı terminal kapatıldı. Aşağıdaki ilk deneme kayıtları tarihsel olarak korunur. Kullanıcı yeniden istemedikçe yeni giriş/migration işlemi yapılmaz; proje veya yerel dosyalar silinmedi, teknoloji kararı değiştirilmedi.

- `npx --yes supabase@3.5.0 projects list --output json` çalıştırıldı; çıkış kodu 1: `Access token not provided. Supply an access token by running supabase login or setting the SUPABASE_ACCESS_TOKEN environment variable.` Kullanıcının giriş talebi sonrasındaki kontrol de aynı sonucu verdi.
- Eklenti aramasında Supabase bulundu; bağlı değildi. Bağlantı önerildi, tamamlandığı doğrulanmadı.
- Kullanıcı Chrome'da bağlantının açılmasını istedi. CLI otomatik giriş oturumu doğrulama kodu aşamasına ulaştı ama tamamlanmadan iptal edildi. Kod/bağlantı/token kaydedilmedi. Chrome ve etkileşimli giriş penceresi açma işlemleri otomatik onay incelemesinde `blocked by policy` ile reddedildi; ayrıntılı gerekçe verilmedi. Kullanıcının kendi terminalinde çalıştıracağı CLI giriş komutu paylaşıldı.
- `.env.local` ve Supabase bağlantı ortam değişkenleri bulunmadı. Anonim API kontrolü eksik URL'de durdu; ağ üzerinden erişim reddi test edilmiş sayılmaz.
- Proje adı/bölgesi, güncel PostgreSQL tam sürümü, tablo/işlev izinleri ve migration geçmişi **yeniden gözlenemedi**. C'deki 17.12 / 170012 kaydı güncel asistan sorgusu gibi sunulmaz.
- [Migration ve güvenli uygulama sırası](VERITABANI_MODELI.md), [salt okunur ön kontrol](../supabase/verification/phase3-preflight.sql), [Faz 3 devri](devir/faz-3.md). Var olan veri sıfırlanmadı; yeni proje/ücretli kaynak oluşturulmadı.

Kullanıcının kendi PowerShell terminalinde, proje kökünden:

```powershell
. .\scripts\use-node.ps1
npx --yes supabase@3.5.0 login --name stockmind-d3 --output-format text --agent no
```

Girişten sonra proje referansı `ulebuqbhambulpkmewkg` ve ortam doğrulanarak aynı Faz 3'e devam edilir. Token, parola veya doğrulama kodu sohbete gönderilmez.

## Mevcut durum

- Kullanıcı Supabase hesabı/projesi olmadığını belirtti; tarayıcıda hesap açma adımına geçti.
- Paylaşılan ekran organizasyon sayfasını gösteriyor; o ekranda mevcut organizasyon yoktu.
- Sonraki kullanıcı ekranında **StockMind / FREE** organizasyonu ve yeni proje formu görüldü. Ardından kullanıcı projeyi açtığını bildirdi, sürüm sorgusunun sonucunu ekran görüntüsüyle ve projenin SQL Editor adresini metinle paylaştı.
- Supabase eklentisi bulundu, ancak bağlı olduğu doğrulanmadı.
- CLI 3.5.0 çalışıyor. İlk girişte JSON modunun etkileşimli istemi engellemesi, metin çıktısıyla çözüldü.
- Kullanıcı tarayıcıda “user not found” hatası bildirdi. Proje listeleme yetkilendirme bulunmadığını bildirdi; ilk giriş oturumu iptal edilip yeniden başlatıldı. İkinci giriş tamamlanmadı ve panel doğrulamasından sonra bekleyen CLI oturumu iptal edildi.
- **C'nin proje/hesap erişimi ve sürüm kabulü, kullanıcının yetkili Supabase panelindeki gerçek sorgu çıktısıyla doğrulandı.** Asistanın CLI/MCP bağlantısı kurulmuş sayılmaz; D Faz 3'te migration uygulamadan önce araç erişimi ayrıca hazırlanmalıdır.
- Anahtar, parola ve giriş kodları bu kayda eklenmedi. İş tablosu veya migration oluşturulmadı.

## Hazırlık adımları

1. Supabase hesabında StockMind organizasyonunu oluştur. Eğitim geliştirmesi için Free plan kullanılır; plan ve proje sınırı gerçek hesapta kontrol edilir. Ücretli plana otomatik geçilmez.
2. Bağlı eklenti veya `npx --yes supabase@3.5.0 login --name stockmind-c --output-format text --agent no` ile yetkili erişimi tamamla. Giriş kodunu kalıcı dosyaya yazma. CLI bağlantısı tamamlanamazsa kullanıcı kendi yetkili panelindeki SQL Editor üzerinden aşağıdaki salt okunur sorguyu çalıştırabilir; kanıtın kullanıcı tarafından sağlandığı ve CLI erişiminin ayrı durumu açıkça kaydedilir.
3. Önce organizasyon/projeleri listele. StockMind projesi varsa amacını ve erişimini incele; aynı işi karşılayan ikinci bir proje oluşturma.
4. Gerekirse ücretsiz organizasyonda stockmind-dev geliştirme projesini oluştur. Bölgeyi ve planı kaydet. Formda Data API açık, yeni tablolara otomatik API yetkisi kapalı ve yeni tablolarda otomatik RLS açık seçilir; gerçek tablo politikaları D Faz 3/4'te ayrıca doğrulanır. Sırları yerel güvenli ortamda tut; devir/Git kayıtlarına yalnız gizli olmayan proje referansı gibi bilgileri yaz.
5. Proje hazır olduğunda aşağıdaki salt okunur sorguyu çalıştır; gerçek sonucu bu belgeye, teknoloji tablosuna ve C sürüm kanıtına işle.
6. Proje erişimi ve sorgu doğrulanana kadar bu C maddesini tamamlandı gösterme. Bu kontrolde iş tablosu, kullanıcı verisi veya migration oluşturma.

```sql
select
  current_setting('server_version') as postgres_version,
  current_setting('server_version_num') as postgres_version_num,
  current_database() as database_name;
```

## Gerçek doğrulama kaydı

| Alan | Değer |
|---|---|
| Organizasyon | StockMind / Free — kullanıcı ekranında görüldü; organizasyon kimliği henüz API'den okunmadı. |
| Geliştirme projesi referansı | **ulebuqbhambulpkmewkg** — kullanıcı SQL Editor adresini paylaştı. |
| Proje adı / bölge | stockmind-dev adı ve Auto bölge seçimi önerildi; kaydedilmiş görünen ad ve gerçek coğrafi bölge ayrıca okunmadı. D Faz 3'te doğru proje referansı üzerinden kontrol edilir. |
| Hazır olma durumu | Kullanıcının panelinde salt okunur SQL sorgusu başarıyla sonuç döndürdü. API sağlık kontrolü ayrıca çalıştırılmadı. |
| Hesap erişimi | Kullanıcının yetkili panel erişimi sorgu çıktısıyla doğrulandı; asistan CLI/MCP erişimi tamamlanmadı. |
| PostgreSQL sürümü / sürüm numarası | **17.12 / 170012** |
| Veritabanı adı | **postgres** |
| Kanıt ve tarih | 8 Aralık 2026, Europe/Istanbul; kullanıcı tarafından paylaşılan sorgu sonuç ekranı ve proje adresi. Sorguyu asistanın çalıştırdığı iddia edilmez. |

[Geliştirme projesi](https://supabase.com/dashboard/project/ulebuqbhambulpkmewkg), [kullanıcının paylaştığı SQL Editor kaydı](https://supabase.com/dashboard/project/ulebuqbhambulpkmewkg/sql/d7107ab6-1821-4823-82bd-c262a15d54ff). Bu panel bağlantıları yetkili hesap gerektirir; herkese açık uygulama/demo bağlantısı değildir.

C'nin veritabanı hazırlığı tamamlandı. Sonraki geliştirme sırasında aynı proje referansı korunur; gerçek araç bağlantısı, tablo/işlev izinleri ve RLS politikaları D Faz 3/4 kapsamındadır. Formda önerilen güvenlik kutularının son kaydedilmiş değerleri bu sorguyla doğrulanmış sayılmaz.

Free plan 8 Aralık 2026'da 0 USD/ay ve sınırlı kapasiteyle listeleniyordu; hareketsiz projeler duraklatılabilir. Gelecekteki tüm kullanımın ücretsiz olacağı varsayılmaz. [Fiyatlandırma](https://supabase.com/pricing), [proje başlangıç rehberi](https://supabase.com/docs/guides/getting-started/quickstarts/nextjs), [CLI giriş başvurusu](https://supabase.com/docs/reference/cli/supabase-login).
