# Dört kalite ilkesi

Öğretmenin C-d kriteri bu ilkelerin hem yol haritasında hem AI kurallarında açıklanmasını ister. ROADMAP.md ve AGENTS.md bu belgeye uyumludur.

| İlke | Uygulama kararı | Görülebilir kanıt |
|---|---|---|
| Güvenlik | İzinli yönetici, sunucu doğrulaması, RLS ve işlev izinleri, sır yönetimi, atomik hareket/bakiye ve tekrar kimliği | D3–D9: T02, T06–T11, T24–T25. Yetkisiz doğrudan isteğin reddi ve gerçek iki eş zamanlı DB isteği; yalnız mock yeterli değil. |
| Performans ve hız | D10'da sunucuda sayfalama/kararlı sıralama ve gerekli indeks; D11'de özet sorguları, D14'te ölçülen sorunların düzeltilmesi | T12/T14/T21; kullanılan sentetik veri büyüklüğü, sorgu ve gözlenen süre kaydedilir. Belirsiz hız yüzdesi vaat edilmez. |
| Kullanıcı deneyimi | Türkçe etiket/hata, işlem sonucu, boş/yükleniyor/hata, çift gönderim davranışı, klavye ve dar ekran | D1 akış tasarımı; D4/D7–D9 işlem durumları; D14–D15 T20/T21. Hata yalnız renk değişimiyle anlatılmaz. |
| Ön yüz kalitesi | Seçilen Stitch ekranları, ortak tipografi/boşluk/tablo/kart/buton, okunabilir veri | D1 tasarım kaydı, D2 ortak çerçeve ve D14 ekran incelemesi. Tasarım kaydıyla gerçek masaüstü/dar ekran karşılaştırılır. |

## Araç ve kontrol sınırları

Biome kod biçimi ve lint, TypeScript tip kontrolü, Vitest saf hesap/iş kuralı testleri, Playwright tarayıcı akışları için seçilmiştir. Tam sürümler [teknoloji kararında](TEKNOLOJILER.md) bulunur. Bu araçların seçilmiş olması herhangi bir testin çalıştığı anlamına gelmez.

Stok ve erişim kontrolleri ilgili fazda doğrulanır; D15 tüm kontrollerin ilk kez yapıldığı faz değildir. Migration ve atomik işlem kontrolleri gerçek geliştirme veritabanında yapılır; canlı veride deneme sıfırlaması yapılmaz. Başarısız işlemde hem bakiye hem hareketin değişmediği kontrol edilir.

Liste, panel ve CSV aynı veri/filtre kurallarını kullanır. Analiz için işlemsiz gün, zaman dilimi, eksik geçmiş, sıfır çıkış ve düzeltme ayrımı test edilir. Ayrıntılar [test planında](TEST_PLANI.md), faz dağılımı [yol haritasındadır](../ROADMAP.md).

Performans yüzdesi veya belirli yanıt süresi ölçülmediyse vaat edilmez. Gereksiz mimari karmaşıklık kalite artışı olarak gösterilmez. Yapılmayan erişilebilirlik denetimi sertifika ya da tam standart uyumu gibi sunulmaz.
