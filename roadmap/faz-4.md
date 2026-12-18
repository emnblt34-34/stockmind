# Faz 4 - Yerel PostgreSQL bağlantısı ve yönetici girişi

- Resmî değerlendirme: D
- Teknik durum: DEVAM_EDIYOR
- Danışman değerlendirmesi: INCELENMEDI

## Hedef

Next.js uygulamasını Faz 3'te kurulan yerel PostgreSQL'e bağla. Supabase hizmeti ve anahtarları olmadan yalnız izinli yöneticinin oturum açıp korunan verilere erişebilmesini sağla.

Çalışma klasöründe Supabase Auth kullanan bir giriş taslağı görüldü. Önce Git durumunu kontrol et. Mevcut form, korumalı sayfalar, sunucu işlemleri ve SQL değişikliklerini incele. Kullanıcı çalışmalarını koru. Taslağın varlığı kabul kanıtı sayılmaz.

## Ön koşul ve okunacaklar

Önceki çalışma noktasını docs/devir/faz-3.md dosyasından doğrula. Önceki faz teknik olarak tamamlanmadıysa yeni fazı başlatma.

AGENTS.md ve DURUM.md yanında yalnız gerekli belgeler:

- docs/LOCAL_GELISTIRME.md
- docs/VERITABANI_MODELI.md
- docs/TEKNOLOJILER.md
- docs/TEST_PLANI.md (T01–T02)
- docs/IS_KURALLARI.md
- docs/KALITE_ILKELERI.md

## Yapılacaklar

- [ ] Yalnız sunucudan yerel PostgreSQL'e kısıtlı bir uygulama rolüyle bağlan. Kurulum hesabı, tablo sahibi veya RLS'yi atlayan rol kullanma.
- [ ] Yerel oturum için bakımı sürdürülen bir kimlik doğrulama çözümü seç. Giriş, çıkış, süre sonu ve oturum iptalini uygula. Yerel `auth.users` test satırı tek başına kimlik kanıtı olamaz.
- [ ] Doğrulanmış kimliği `allowed_users` ile eşleştir. İstek gövdesinden gelen kullanıcı kimliğine güvenme. Bağlantı tekrar kullanıldığında istekler arasında kimlik taşınmadığını doğrula.
- [ ] Oturumu ve veri erişimini arayüzden ayır. E'de Supabase'e geçerken iş kuralları aynı kalabilsin. Yerel kimlik kurulumunu ortak migration dosyalarından ayrı tut.
- [ ] Gereken yeni sürücü veya oturum paketinin gerekçesini, uyumluluğunu ve kesin sürümünü kaydet. npm kilidini gerçek kurulumla güncelle. Kurulum ve çalıştırma adımlarını sır içermeden docs/LOCAL_GELISTIRME.md içine yaz.
- [ ] Herkese açık kayıtla rastgele kişilerin stok erişimi kazanmasını engelle; izinli kullanıcı ataması güvenli yönetim işlemi olsun.
- [ ] Sunucu tarafında oturum ve izin kontrolü uygula; yalnız buton/sayfa gizlemeye dayanma.
- [ ] Veritabanı RLS ve tablo/işlev yetkilerini birlikte ayarla; anonim veya izinsiz oturum sahibine erişim verme.
- [ ] Hatalı giriş, süresi dolmuş oturum ve çıkış sonrası davranışı anlaşılır hale getir.

## Kabul ölçütleri

- [ ] Supabase ortam değişkenleri ve hizmetleri yokken yerel uygulama açılıyor. T01 için izinli yönetici giriş yapabiliyor, korunan sayfaya ve gerçek DB üzerinden yetki gerektiren bir işleme erişebiliyor, çıkış yapabiliyor.
- [ ] Hatalı giriş ve süresi dolmuş oturum erişim sağlamıyor. Yerel DB erişilemezse uygulama yetki vermiyor.
- [ ] T02 için oturumsuz ve izinsiz kullanıcıların doğrudan okuma/yazma istekleri reddediliyor. Uygulama ve gerçek PostgreSQL rolüyle yapılan kontroller ayrı kaydediliyor.
- [ ] Oturum kapatıldıktan sonra korunan işlemler çalışmıyor.
- [ ] İstemci kendi yetkisini yükseltemiyor.

## Dört kalite odağı

- Güvenlik: Yetki hem sunucuda hem veritabanında denetleniyor.
- Performans ve hız: Aynı oturum gereksiz tekrar sorgularıyla yavaşlatılmıyor.
- Kullanıcı deneyimi: Giriş hataları güvenli ve Türkçe.
- Ön yüz kalitesi: Form, odak ve hata etiketleri tasarımla uyumlu.

## Kapsam sınırı

Özel parola saklama sistemi, sahte oturum, otomatik yönetici girişi, kullanıcı yönetim paneli veya çalışan rolü ekleme. Supabase Auth ve uzak veritabanı geçişi E aşamasına aittir. Kategori ve ürün işlemlerine geçme.

## Öğrenme kontrolü

Kimlik doğrulama ile yetkilendirme arasındaki fark nedir?

## Bu fazı yeni sohbette başlat

[Başlangıç promptu](../prompts/faz-4-baslat.txt)

## Kapanış ve devir

docs/devir/faz-4.md, DURUM.md, ROADMAP.md ve bu dosyanın Teknik durum/TODO alanlarını gerçek sonuçla güncelle. Başarıda prompts/faz-5-baslat.txt dosyasının TAM içeriğini yeni sohbet için kod bloğunda ver ve dur. Öğretmen onayı ayrıca kaydedilir. Engel varsa aynı fazın devam promptu verilir.
