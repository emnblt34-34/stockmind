# Dağıtım planı

**Durum:** E ve F aşamalarında doldurulacak taslak; dağıtım yapılmadı.

- Hedef: Vercel web uygulaması + Supabase veritabanı/oturum.
- Canlı URL: Henüz yok.
- Gerçek GitHub URL: https://github.com/emnblt34-34/stockmind — herkese açık (public); 8 Aralık 2026'da kullanıcının isteğiyle açıldı, oturumsuz erişim doğrulandı.
- Geliştirme veritabanı: ulebuqbhambulpkmewkg, PostgreSQL 17.12; kullanıcının yetkili panelindeki sorgu çıktısıyla doğrulandı. Uzak bağlantı ve güncel sürüm E aşamasında doğrulanacak, kanıt docs/SUPABASE_HAZIRLIK.md içinde.
- Demo veritabanı/ortam ayrımı: E aşamasında netleştirilecek.
- Node ana sürümü: C kararı **24.x**; yerel hedef 24.23.0 / npm 11.21.3. E'de gerçek Vercel ayarı ve build/runtime sürümleri doğrulanacak; platform yamasının sabit kalacağı varsayılmaz.
- Ortam değişkeni adları: D Faz 2 ve E aşamasında sır değerleri olmadan kaydedilecek.
- Auth yönlendirme URL'leri: Gerçek yerel ve canlı adreslere göre eklenecek.
- Migration sırası: E aşamasında ortak migration dosyaları hedef geçmişiyle karşılaştırılır. Yerel kimlik ve test kurulumu uzak plana dahil edilmez.
- Demo başlangıç verisi: Sentetik; gerçek işletme verisi yok.
- Geri dönüş: Önceki çalışan uygulama dağıtımı ve uyumlu DB migration stratejisi E aşamasında belgelenecek; veri kaybına yol açan otomatik sıfırlama yapılmayacak.
- Alan adı şartı: Öğretmenin platform alt alan adı / özel alan adı kabulü henüz bilinmiyor.
- Hesap planı ve kullanım sınırları: Kurulumda doğrulanacak; ücretsiz kullanım veya maliyetsiz ölçeklenme garanti edilmez.

GitHub entegrasyonunun dağıtım başlatma davranışı F aşamasında bilinçli yapılandırılır [K11]. Her push'un istemeden canlı veriyi veya uygulamayı değiştirmesine izin veren bir akış gelişigüzel kurulmaz.
