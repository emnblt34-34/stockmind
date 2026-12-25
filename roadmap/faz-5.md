# Faz 5 - Kategori yönetimi

- Resmî değerlendirme: D
- Teknik durum: TAMAMLANDI (yerel kapsam); [devir](../docs/devir/faz-5.md)
- Danışman değerlendirmesi: INCELENMEDI

## Hedef

Ürünleri gruplamak için küçük ve güvenli bir kategori yönetimi oluşturmak.

## Ön koşul ve okunacaklar

Önceki çalışma noktasını docs/devir/faz-4.md dosyasından doğrula. Önceki faz teknik olarak tamamlanmadıysa yeni fazı başlatma.

AGENTS.md ve DURUM.md yanında yalnız gerekli belgeler:

- docs/IS_KURALLARI.md
- docs/TEST_PLANI.md

## Yapılacaklar

- [x] Basit kategori listeleme, ekleme ve ad düzenleme işlemlerini oluştur.
- [x] Boş ve tekrar kategori adlarını tutarlı normalleştirmeyle denetle.
- [x] İşlemleri izinli yöneticiyle sınırla; doğrudan veri isteğinde de kontrol et.
- [x] Ürün bağlı kategorinin silinmesinin ilişkileri bozmasını engelle.
- [x] Boş, yükleniyor ve hata durumlarını ortak bileşenlerle göster.

## Kabul ölçütleri

- [x] Geçerli kategori kaydediliyor ve düzenleniyor.
- [x] Boş/tekrar ad ve yetkisiz değişiklik reddediliyor.
- [x] İlişkili ürünleri bozan silme engelleniyor.

## Dört kalite odağı

- Güvenlik: İzinli kullanıcı, sunucu doğrulaması ve veri bütünlüğü korunur.
- Performans ve hız: Gereksiz sorgu, paket ve kapsam eklenmez.
- Kullanıcı deneyimi: Türkçe, anlaşılır işlem/hata/boş durumları kullanılır.
- Ön yüz kalitesi: Ortak Stitch tasarımı ve bileşenleri izlenir.

## Kapsam sınırı

Alt kategori, kategori ağacı veya tedarikçi modülü ekleme.

## Öğrenme kontrolü

Bir kategori silindiğinde bağlı ürünlere ne olmalıdır?

## Bu fazı yeni sohbette başlat

[Başlangıç promptu](../prompts/faz-5-baslat.txt)

## Kapanış ve devir

docs/devir/faz-5.md, DURUM.md, ROADMAP.md ve bu dosyanın Teknik durum/TODO alanlarını gerçek sonuçla güncelle. Başarıda prompts/faz-6-baslat.txt dosyasının TAM içeriğini yeni sohbet için kod bloğunda ver ve dur. Öğretmen onayı ayrıca kaydedilir. Engel varsa aynı fazın devam promptu verilir.
