# Faz 4 - Giriş ve erişim denetimi

- Resmî değerlendirme: D
- Teknik durum: PLANLANDI
- Danışman değerlendirmesi: INCELENMEDI

## Hedef

Yalnız izinli yöneticinin uygulama verilerine erişmesini sağlamak.

## Ön koşul ve okunacaklar

Önceki çalışma noktasını docs/devir/faz-3.md dosyasından doğrula. Önceki faz teknik olarak tamamlanmadıysa yeni fazı başlatma.

AGENTS.md ve DURUM.md yanında yalnız gerekli belgeler:

- docs/IS_KURALLARI.md
- docs/KALITE_ILKELERI.md

## Yapılacaklar

- [ ] Supabase Auth ile giriş, çıkış ve oturum kontrolünü oluştur; ilk sürümde tek yönetici rolü kullan.
- [ ] Herkese açık kayıtla rastgele kişilerin stok erişimi kazanmasını engelle; izinli kullanıcı ataması güvenli yönetim işlemi olsun.
- [ ] Sunucu tarafında oturum ve izin kontrolü uygula; yalnız buton/sayfa gizlemeye dayanma.
- [ ] Veritabanı RLS ve tablo/işlev yetkilerini birlikte ayarla; anonim veya izinsiz oturum sahibine erişim verme.
- [ ] Hatalı giriş, süresi dolmuş oturum ve çıkış sonrası davranışı anlaşılır hale getir.

## Kabul ölçütleri

- [ ] Geçerli yönetici giriş/çıkış yapabiliyor.
- [ ] Oturumsuz ve izin verilmemiş kullanıcı doğrudan veri isteğinde de reddediliyor.
- [ ] Oturum kapatıldıktan sonra korunan işlemler çalışmıyor.
- [ ] İstemci kendi yetkisini yükseltemiyor.

## Dört kalite odağı

- Güvenlik: Yetki hem sunucuda hem veritabanında denetleniyor.
- Performans ve hız: Aynı oturum gereksiz tekrar sorgularıyla yavaşlatılmıyor.
- Kullanıcı deneyimi: Giriş hataları güvenli ve Türkçe.
- Ön yüz kalitesi: Form, odak ve hata etiketleri tasarımla uyumlu.

## Kapsam sınırı

Yeni kullanıcı yönetim paneli veya çalışan rolü ekleme; parolaları kendin saklayan sistem kurma.

## Öğrenme kontrolü

Kimlik doğrulama ile yetkilendirme arasındaki fark nedir?

## Bu fazı yeni sohbette başlat

[Başlangıç promptu](../prompts/faz-4-baslat.txt)

## Kapanış ve devir

docs/devir/faz-4.md, DURUM.md, ROADMAP.md ve bu dosyanın Teknik durum/TODO alanlarını gerçek sonuçla güncelle. Başarıda prompts/faz-5-baslat.txt dosyasının TAM içeriğini yeni sohbet için kod bloğunda ver ve dur. Öğretmen onayı ayrıca kaydedilir. Engel varsa aynı fazın devam promptu verilir.
