# Faz 6 - Ürün yönetimi

- Resmî değerlendirme: D
- Teknik durum: TAMAMLANDI — gerçek yerel kapsam ([devir](../docs/devir/faz-6.md))
- Danışman değerlendirmesi: INCELENMEDI

## Hedef

Stok takibinin temel kayıtlarını doğru doğrulamalarla yönetmek.

## Ön koşul ve okunacaklar

Önceki çalışma noktasını docs/devir/faz-5.md dosyasından doğrula. Önceki faz teknik olarak tamamlanmadıysa yeni fazı başlatma.

AGENTS.md ve DURUM.md yanında yalnız gerekli belgeler:

- docs/IS_KURALLARI.md
- docs/tasarim/README.md

## Yapılacaklar

- [x] Ürün listeleme, ekleme ve düzenleme ekranlarını mevcut kategori seçimiyle oluştur.
- [x] Üründe SKU, ad, kategori, minimum stok, tedarik süresi ve güvenlik günü alanlarını doğrula; maliyet gösterilecekse negatif olmayan kesin para temsili kullan. (Maliyet gösterilmiyor; alan eklenmedi.)
- [x] SKU için trim ve büyük/küçük harf politikasını belirle; veritabanında benzersizliği de uygula.
- [x] Hareket geçmişi bulunan ürünü silmek yerine arşivle; arşivli ürünün yeni hareketini engelle.
- [x] Stok miktarını ürün düzenleme formundan serbestçe değiştirilebilir yapma; açılış stoğu D'nin 7. fazında hareketle girilecek.

## Kabul ölçütleri

- [x] Geçerli ürün ekleniyor, düzenleniyor ve arşivleniyor.
- [x] Boş ad, yinelenen SKU, negatif eşik ve geçersiz miktarlar reddediliyor.
- [x] Yetkisiz ürün değişikliği API/veritabanında engelleniyor.
- [x] Arşivleme geçmişi kaybettirmiyor.

## Dört kalite odağı

- Güvenlik: Tüm girişler sunucuda doğrulanıyor.
- Performans ve hız: Ürün sorguları gerekli alanlarla sınırlı.
- Kullanıcı deneyimi: Alan yanında açıklama ve hata var.
- Ön yüz kalitesi: Tablo ve form bileşenleri tutarlı.

## Kapsam sınırı

Barkod okuyucu, çoklu birim dönüşümü veya tedarikçi otomasyonu ekleme.

## Öğrenme kontrolü

Bir ürünün stok miktarını neden ürün bilgisi formundan değiştirmiyoruz?

## Bu fazı yeni sohbette başlat

[Başlangıç promptu](../prompts/faz-6-baslat.txt)

## Kapanış ve devir

docs/devir/faz-6.md, DURUM.md, ROADMAP.md ve bu dosyanın Teknik durum/TODO alanlarını gerçek sonuçla güncelle. Başarıda prompts/faz-7-baslat.txt dosyasının TAM içeriğini yeni sohbet için kod bloğunda ver ve dur. Öğretmen onayı ayrıca kaydedilir. Engel varsa aynı fazın devam promptu verilir.
