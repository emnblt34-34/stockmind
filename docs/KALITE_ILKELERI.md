# Dört kalite ilkesi

Öğretmenin C-d kriteri bu ilkelerin hem yol haritasında hem AI kurallarında açıklanmasını ister. ROADMAP.md ve AGENTS.md bu belgeye uyumludur.

| İlke | Uygulama kararı | Görülebilir kanıt |
|---|---|---|
| Güvenlik | İzinli kullanıcı, sunucu doğrulaması, RLS/izinler, sır yönetimi ve atomik stok değişikliği | Yetkisiz isteğin reddi; yetersiz stok/eş zamanlılık testi; sır içermeyen commit |
| Performans ve hız | Küçük kapsam, sayfalama, gerekli indeks, kısa işlemler, gereksiz bağımlılıklardan kaçınma | Örnek veriyle liste/özet davranışı; ihtiyaç varsa gerçek süre ölçümü |
| Kullanıcı deneyimi | Türkçe formlar, görünür sonuç, boş/yükleniyor/hata durumu, klavye ve dar ekran | Temel iş akışının çalışması ve ekran kontrolü |
| Ön yüz kalitesi | Tek tasarım sistemi, tutarlı tablo/kart/buton, okunabilir tipografi | Stitch kararlarıyla çalışan ekranların karşılaştırılması |

Performans yüzdesi veya belirli yanıt süresi ölçülmediyse vaat edilmez. Gereksiz mimari karmaşıklık kalite artışı olarak gösterilmez. Yapılmayan erişilebilirlik denetimi sertifika ya da tam standart uyumu gibi sunulmaz.
