# Faz 9 - Hareket geçmişi ve gerekçeli düzeltme

- Resmî değerlendirme: D
- Teknik durum: TAMAMLANDI — gerçek yerel kapsam ([devir](../docs/devir/faz-9.md))
- Danışman değerlendirmesi: INCELENMEDI

## Hedef

Stok değişikliklerini görünür kılmak ve sayım farklarını geçmişi koruyarak düzeltmek.

## Ön koşul ve okunacaklar

Önceki çalışma noktasını docs/devir/faz-8.md dosyasından doğrula. Önceki faz teknik olarak tamamlanmadıysa yeni fazı başlatma.

AGENTS.md ve DURUM.md yanında yalnız gerekli belgeler:

- docs/IS_KURALLARI.md
- docs/TEST_PLANI.md

## Yapılacaklar

- [x] Hareket listesinde ürün, tür, miktar, zaman, kullanıcı ve açıklamayı göster.
- [x] Gerekçesi zorunlu düzeltme girişi/çıkışını mevcut atomik işlem modülüne ekle.
- [x] Düzeltmelerde yetki, pozitif miktar, yetersiz stok ve tekrar istek kurallarını koru.
- [x] Geçmiş kaydı sessizce değiştirme/silme; düzeltmeyi yeni hareket olarak kaydet.
- [x] Türleri veride ve arayüzde ayır; sayım düzeltmelerini sonraki tüketim analizine dahil etme.

## Kabul ölçütleri

- [x] Stok 13 iken gerekçeli 2 düzeltme çıkışı sonucu 11 ve yeni kayıt.
- [x] Geçmiş korunuyor; gerekçesiz düzeltme yapılamıyor.
- [x] Düzeltme negatife düşüremiyor ve tekrar istek çift kayıt üretmiyor.

## Dört kalite odağı

- Güvenlik: İzinli kullanıcı, sunucu doğrulaması ve veri bütünlüğü korunur.
- Performans ve hız: Gereksiz sorgu, paket ve kapsam eklenmez.
- Kullanıcı deneyimi: Türkçe, anlaşılır işlem/hata/boş durumları kullanılır.
- Ön yüz kalitesi: Ortak Stitch tasarımı ve bileşenleri izlenir.

## Kapsam sınırı

Satış iadesi, muhasebe veya sipariş modülü ekleme.

## Öğrenme kontrolü

Yanlış stok bilgisini geçmişi silmeden nasıl düzeltebiliriz?

## Bu fazı yeni sohbette başlat

[Başlangıç promptu](../prompts/faz-9-baslat.txt)

## Kapanış ve devir

docs/devir/faz-9.md, DURUM.md, ROADMAP.md ve bu dosyanın Teknik durum/TODO alanlarını gerçek sonuçla güncelle. Başarıda prompts/faz-10-baslat.txt dosyasının TAM içeriğini yeni sohbet için kod bloğunda ver ve dur. Öğretmen onayı ayrıca kaydedilir. Engel varsa aynı fazın devam promptu verilir.
