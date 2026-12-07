# Faz 14 - Kullanılabilirlik ve performans iyileştirmeleri

- Resmî değerlendirme: D
- Teknik durum: PLANLANDI
- Danışman değerlendirmesi: INCELENMEDI

## Hedef

Çalışan ekranların günlük kullanımını ve gerekli performans iyileştirmelerini tamamlamak.

## Ön koşul ve okunacaklar

Önceki çalışma noktasını docs/devir/faz-13.md dosyasından doğrula. Önceki faz teknik olarak tamamlanmadıysa yeni fazı başlatma.

AGENTS.md ve DURUM.md yanında yalnız gerekli belgeler:

- docs/TEST_PLANI.md
- docs/KALITE_ILKELERI.md

## Yapılacaklar

- [ ] Masaüstü/dar ekranda gezinme, form ve tabloları incele.
- [ ] Klavye odağı, alan etiketi, kontrast ve metinle hata anlatımını kontrol et.
- [ ] Boş/yükleniyor/hata/başarı durumlarını tutarlı hale getir; çift gönderim davranışını doğrula.
- [ ] Stitch çıktılarıyla çalışan ekranları karşılaştır; ortak bileşen tutarsızlıklarını düzelt.
- [ ] Gözlenen yavaş sorgu veya gereksiz istek varsa küçük düzeltme yap; ölçülmemiş hız iddiası yazma.

## Kabul ölçütleri

- [ ] Dar ekranda ve klavyeyle temel işlemler yapılabiliyor.
- [ ] Boş/yükleniyor/hata durumları tutarlı.
- [ ] Düzeltmeler stok ve yetki kurallarını bozmuyor.
- [ ] Ekran ve performans notları gerçek gözleme dayanıyor.

## Dört kalite odağı

- Güvenlik: Yetkisiz ve tekrar istekler özellikle sınanıyor.
- Performans ve hız: Yavaş sorgu/ekran yalnız gözlenen ihtiyaç kadar iyileştiriliyor.
- Kullanıcı deneyimi: Anlaşılmaz hata metinleri düzeltiliyor.
- Ön yüz kalitesi: Tasarım ile çalışan ekran karşılaştırılıyor.

## Kapsam sınırı

E kapsamındaki üretim hazırlığını veya F kapsamındaki yayını başlatma.

## Öğrenme kontrolü

Görsel kalite ile kullanılabilirliği nasıl birlikte değerlendiririz?

## Bu fazı yeni sohbette başlat

[Başlangıç promptu](../prompts/faz-14-baslat.txt)

## Kapanış ve devir

docs/devir/faz-14.md, DURUM.md, ROADMAP.md ve bu dosyanın Teknik durum/TODO alanlarını gerçek sonuçla güncelle. Başarıda prompts/faz-15-baslat.txt dosyasının TAM içeriğini yeni sohbet için kod bloğunda ver ve dur. Öğretmen onayı ayrıca kaydedilir. Engel varsa aynı fazın devam promptu verilir.
