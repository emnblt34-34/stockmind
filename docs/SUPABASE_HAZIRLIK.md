# Supabase geliştirme ortamı hazırlığı

Güncelleme: 8 Aralık 2026. C aşamasının hesap/proje erişimi ve PostgreSQL sürümü kabul maddesi izlenir. İş tabloları ve migration D Faz 3'te oluşturulacaktır.

## Mevcut durum

- Kullanıcı Supabase hesabı/projesi olmadığını belirtti; tarayıcıda hesap açma adımına geçti.
- Paylaşılan ekran organizasyon sayfasını gösteriyor; o ekranda mevcut organizasyon yoktu.
- Sonraki kullanıcı ekranında **StockMind / FREE** organizasyonu ve yeni proje formu görüldü. Organizasyon oluşturma adımı kullanıcı arayüzünde doğrulandı; proje henüz hazır gösterilmedi.
- Supabase eklentisi bulundu, ancak bağlı olduğu doğrulanmadı.
- CLI 3.5.0 çalışıyor. İlk girişte JSON modunun etkileşimli istemi engellemesi, metin çıktısıyla çözüldü.
- Kullanıcı tarayıcıda “user not found” hatası bildirdi. Proje listeleme yetkilendirme bulunmadığını bildirdi; ilk giriş oturumu iptal edilip yeniden başlatıldı. İkinci girişte de doğrulama tamamlandığı gözlenmedi.
- Kullanıcı proje formu için yönlendirmeden sonra “tamam açtım” dedi. Gerçek proje adresi ve panelde çalıştırılan sürüm sorgusunun sonucu bekleniyor; yalnız bu beyanla proje/DB sürümü doğrulandı sayılmadı.
- Proje erişimi ve PostgreSQL tam sürümü henüz doğrulanmadı. Anahtar, parola ve giriş kodları bu kayda eklenmedi.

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

## Doğrulanacak kayıt

| Alan | Değer |
|---|---|
| Organizasyon | StockMind / Free — kullanıcı ekranında görüldü; organizasyon kimliği henüz API'den okunmadı. |
| Geliştirme projesi adı / referansı | BEKLİYOR |
| Bölge / hazır olma durumu | BEKLİYOR |
| Hesap erişimi | BEKLİYOR |
| PostgreSQL sürümü / sürüm numarası | BEKLİYOR |
| Sorgunun gerçek sonucu ve kontrol tarihi | BEKLİYOR |

Free plan 8 Aralık 2026'da 0 USD/ay ve sınırlı kapasiteyle listeleniyordu; hareketsiz projeler duraklatılabilir. Gelecekteki tüm kullanımın ücretsiz olacağı varsayılmaz. [Fiyatlandırma](https://supabase.com/pricing), [proje başlangıç rehberi](https://supabase.com/docs/guides/getting-started/quickstarts/nextjs), [CLI giriş başvurusu](https://supabase.com/docs/reference/cli/supabase-login).
