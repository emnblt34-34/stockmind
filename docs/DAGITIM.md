# Dağıtım planı

**Durum:** E ve F aşamalarında doldurulacak taslak; dağıtım yapılmadı.

- Hedef: Vercel web uygulaması + Supabase veritabanı/oturum.
- Canlı URL: Henüz yok.
- Gerçek GitHub URL: Henüz yok.
- Geliştirme veritabanı: Henüz oluşturulup doğrulanmadı.
- Demo veritabanı/ortam ayrımı: E aşamasında netleştirilecek.
- Node ana sürümü: C aşaması kararıyla ve hedef destekle eşleştirilecek.
- Ortam değişkeni adları: D Faz 2 ve E aşamasında sır değerleri olmadan kaydedilecek.
- Auth yönlendirme URL'leri: Gerçek yerel ve canlı adreslere göre eklenecek.
- Migration sırası: Gerçek migration dosyalarına göre yazılacak.
- Demo başlangıç verisi: Sentetik; gerçek işletme verisi yok.
- Geri dönüş: Önceki çalışan uygulama dağıtımı ve uyumlu DB migration stratejisi E aşamasında belgelenecek; veri kaybına yol açan otomatik sıfırlama yapılmayacak.
- Alan adı şartı: Öğretmenin platform alt alan adı / özel alan adı kabulü henüz bilinmiyor.
- Hesap planı ve kullanım sınırları: Kurulumda doğrulanacak; ücretsiz kullanım veya maliyetsiz ölçeklenme garanti edilmez.

GitHub entegrasyonunun dağıtım başlatma davranışı F aşamasında bilinçli yapılandırılır [K11]. Her push'un istemeden canlı veriyi veya uygulamayı değiştirmesine izin veren bir akış gelişigüzel kurulmaz.
