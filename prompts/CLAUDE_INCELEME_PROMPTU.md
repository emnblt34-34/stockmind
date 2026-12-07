# Claude için isteğe bağlı ikinci inceleme

Özellikle D Faz 8 stok çıkışı veya D Faz 15 yerel bütünleşik kontrolde kullanılabilir. Ek bir geliştirme fazı değildir; ilgili fazın kalite kontrolüdür.

```text
StockMind projesini yalnız incele; dosya değiştirme.
Önce AGENTS.md, DURUM.md, docs/IS_KURALLARI.md ve incelenen fazın
devir kaydını oku. İncelemeyi ilgili değişiklikler ve gerekli kodla sınırla.

Şunları değerlendir:
- Stok bakiyesi ile hareket kaydı aynı atomik işlemde mi?
- Yetersiz stok ve eş zamanlı çıkış gerçekten engelleniyor mu?
- Aynı işlem tekrar gelirse stok ikinci kez değişiyor mu?
- İzinli kullanıcı kontrolü sunucu/veritabanında var mı?
- İstemci bakiyeyi veya kendi yetkisini doğrudan değiştirebiliyor mu?
- Gizli anahtarlar veya gerçek veriler açığa çıkıyor mu?
- Analiz formülleri, sıfır veri ve tarih sınırları doğru mu?
- Testler gerçek iş riskini yakalıyor mu?

Her bulguyu önem, gerçek dosya/konum, somut hata senaryosu ve
önerilen küçük düzeltmeyle raporla. İncelemediğin dosya veya çalıştırmadığın
test hakkında doğrulanmış gibi konuşma. Bulgu yoksa inceleme kapsamını
ve kalan belirsizlikleri yaz. Yeni özellik veya geniş mimari dönüşüm önerme.
```
