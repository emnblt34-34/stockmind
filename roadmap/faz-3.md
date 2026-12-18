# Faz 3 - Veritabanı modeli ve migration

- Resmî değerlendirme: D
- Teknik durum: BLOKE — kullanıcı Supabase çalışmasını şimdilik erteledi; SQL dosyaları hazır, gerçek DB kabulü eksik.
- Danışman değerlendirmesi: INCELENMEDI

## Hedef

Ürün, kategori ve stok hareketleri için tekrar kurulabilen veri yapısını oluşturmak.

## Ön koşul ve okunacaklar

Önceki çalışma noktasını docs/devir/faz-2.md dosyasından doğrula. Önceki faz teknik olarak tamamlanmadıysa yeni fazı başlatma.

AGENTS.md ve DURUM.md yanında yalnız gerekli belgeler:

- docs/IS_KURALLARI.md
- docs/TEST_PLANI.md
- docs/SUPABASE_HAZIRLIK.md

## Yapılacaklar

- [x] Ürün, kategori, stok hareketi ve izinli kullanıcı ilişkilerini tanımla.
- [x] SKU benzersizliği, pozitif hareket miktarı, negatif olmayan bakiye ve yabancı anahtar kısıtlarını migration dosyasına ekle; gerçek DB sonucu henüz yok.
- [x] İzleme başlangıcı, arşiv durumu, işlem kimliği ve tarih/saat alanlarını iş kurallarıyla eşleştir.
- [x] Migration dosyasını ve gerekli indeksleri hazırla.
- [ ] Migration'ı geliştirme veritabanına uygula ve doğrula.
- [ ] C'de doğrulanan geliştirme proje referansını ve PostgreSQL sürümünü kontrol et; migration için doğru ortamı kullan. Var olan kullanıcı/üretim verisini sıfırlama.
- [ ] C'nin veritabanı kanıtı kullanıcı panelinden geldi; CLI/MCP bağlantısı henüz kurulmadı. Migration öncesinde yetkili araç erişimini tamamla ve projenin görünen adı/bölgesi ile gerçek tablo/işlev izinlerini doğrula.
- [x] Migration'a RLS ve tablo/işlev REVOKE ekle; kullanıcı erişim politikalarını D'nin 4. fazına bırak. Sunucudaki erişim reddi henüz doğrulanmadı.
- [x] Kalıcı seed ekleme; SQL kontrollerini yalnız transaction sonunda geri alınan sentetik verilerle hazırla. Bakiye fixture'ını hareketiyle birlikte tanımla.

## Kabul ölçütleri

- [ ] Migration temiz geliştirme veritabanına uygulanabiliyor.
- [ ] İlişkiler ve temel kısıtlar hatalı veriyi reddediyor.
- [ ] Anonim istemci stok verisine erişemiyor; geliştirme bağlantısı doğrulandı.

## Gerçek sonuç ve kalan TODO — 18 Aralık 2026

**Son karar:** Kullanıcı Supabase işini şimdilik iptal etti; açılan giriş süreci ve yardımcı terminal kapatıldı. Kullanıcı yeniden devam etmek istediğini belirtmedikçe yeni Supabase işlemi başlatılmaz. Son denemede CLI'nin kendi akışı Chrome'u ve kullanıcı terminalini açabildi; başarılı CLI bağlantısı doğrulanmadı. Aşağıdaki ilk deneme/engel kaydı tarihsel olarak korunur.

[Model/kurulum](../docs/VERITABANI_MODELI.md), migration, salt okunur ön kontrol, geri alınan SQL kontrol seti ve anonim API kontrolü hazır. SQL/PL/pgSQL sözdizimi kontrolü gerçek DB uygulaması sayılmaz. Sonuçlar [Faz 3 devrinde](../docs/devir/faz-3.md) tutulur.

CLI 3.5.0 `projects list` gerçek hatası: `Access token not provided. Supply an access token by running supabase login or setting the SUPABASE_ACCESS_TOKEN environment variable.` Supabase eklentisi bağlı görünmüyor. Kullanıcı Chrome üzerinden giriş istedi; Chrome/etkileşimli pencere açma işlemi otomatik onay incelemesince `blocked by policy` ile reddedildi. Kullanıcının kendi terminalinde giriş komutu paylaşıldı; başarı henüz doğrulanmadı. `.env.local` yok; anonim API kontrolü URL eksikliğinde ağ isteği yapmadan durdu.

Kalan işler: yetkili bağlantı, gerçek proje adı/bölgesi ve 17.12 sürüm karşılaştırması, mevcut şema/izin/migration geçmişi incelemesi, migration uygulaması, SQL kısıt/RLS ve HTTP anonim kontrolleri. Kabul ölçütlerinin üçü de açık. Faz 4 başlatılmadı; devam komutu [aynı Faz 3 içindir](../prompts/faz-3-devam.txt).

## Dört kalite odağı

- Güvenlik: İzinli kullanıcı, sunucu doğrulaması ve veri bütünlüğü korunur.
- Performans ve hız: Gereksiz sorgu, paket ve kapsam eklenmez.
- Kullanıcı deneyimi: Türkçe, anlaşılır işlem/hata/boş durumları kullanılır.
- Ön yüz kalitesi: Ortak Stitch tasarımı ve bileşenleri izlenir.

## Kapsam sınırı

Giriş ekranı veya stok işlemlerini henüz geliştirme.

## Öğrenme kontrolü

Migration dosyası neden gereklidir?

## Bu fazı yeni sohbette başlat

[Başlangıç promptu](../prompts/faz-3-baslat.txt)

## Kapanış ve devir

docs/devir/faz-3.md, DURUM.md, ROADMAP.md ve bu dosyanın Teknik durum/TODO alanlarını gerçek sonuçla güncelle. Başarıda prompts/faz-4-baslat.txt dosyasının TAM içeriğini yeni sohbet için kod bloğunda ver ve dur. Öğretmen onayı ayrıca kaydedilir. Engel varsa aynı fazın devam promptu verilir.
