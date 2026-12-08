# Faz 3 - Veritabanı modeli ve migration

- Resmî değerlendirme: D
- Teknik durum: PLANLANDI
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

- [ ] Ürün, kategori, stok hareketi ve izinli kullanıcı ilişkilerini tanımla.
- [ ] SKU benzersizliği, pozitif hareket miktarı, negatif olmayan bakiye ve yabancı anahtar kısıtlarını ekle.
- [ ] İzleme başlangıcı, arşiv durumu, işlem kimliği ve tarih/saat alanlarını iş kurallarıyla eşleştir.
- [ ] Şemayı migration dosyalarıyla kur; gerekli indeksleri ekle ve geliştirme veritabanında doğrula.
- [ ] C'de doğrulanan geliştirme proje referansını ve PostgreSQL sürümünü kontrol et; migration için doğru ortamı kullan. Var olan kullanıcı/üretim verisini sıfırlama.
- [ ] C'nin veritabanı kanıtı kullanıcı panelinden geldi; CLI/MCP bağlantısı henüz kurulmadı. Migration öncesinde yetkili araç erişimini tamamla ve projenin görünen adı/bölgesi ile gerçek tablo/işlev izinlerini doğrula.
- [ ] Dışa açık tabloları başlangıçta erişime kapalı tut; kullanıcı erişim politikalarını D'nin 4. fazına bırak.
- [ ] Yalnız sentetik veri kullan; bakiyeyi geçmişten kopuk doldurma.

## Kabul ölçütleri

- [ ] Migration temiz geliştirme veritabanına uygulanabiliyor.
- [ ] İlişkiler ve temel kısıtlar hatalı veriyi reddediyor.
- [ ] Anonim istemci stok verisine erişemiyor; geliştirme bağlantısı doğrulandı.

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
