# Faz 12 - Açıklanabilir stok önerileri

- Resmî değerlendirme: D
- Teknik durum: TAMAMLANDI — gerçek yerel kapsam ([devir](../docs/devir/faz-12.md))
- Danışman değerlendirmesi: INCELENMEDI

## Hedef

Stok hareketlerinden basit ve gerekçeli karar desteği üretmek.

## Ön koşul ve okunacaklar

Önceki çalışma noktasını docs/devir/faz-11.md dosyasından doğrula. Önceki faz teknik olarak tamamlanmadıysa yeni fazı başlatma.

AGENTS.md ve DURUM.md yanında yalnız gerekli belgeler:

- docs/IS_KURALLARI.md
- docs/TEST_PLANI.md

## Yapılacaklar

- [x] Son 30 tamamlanmış takvim günündeki uygun normal çıkışlardan günlük ortalama hesapla; işlemsiz günleri de paydaya kat.
- [x] Yeterli izleme geçmişi varsa yaklaşık stok yeterlilik gününü ve tedarik+güvenlik günlerine göre önerilen sipariş miktarını hesapla.
- [x] 30 gün geçmişi yoksa Yeterli veri yok; geçmiş tam ama çıkış sıfırsa Bu dönemde çıkış yok durumunu göster.
- [x] Kullanılan dönemi, formülü, varsayımı ve önerinin gerekçesini kullanıcıya kısa metinle göster.
- [x] Hesaplamaları saf, ayrı bir modülde tut; tanımlı örneklerle test et. Öneriden otomatik satın alma yapma.

## Kabul ölçütleri

- [x] 30 günde 90 adet çıkış, mevcut stok 15: ortalama 3/gün, yaklaşık 5 gün yeterlilik.
- [x] Tedarik 7 gün ve güvenlik 3 gün: ceil(3*(7+3)-15) = 15 adet öneri.
- [x] Aynı tüketimde stok 40 ise max(0, ceil(3*(7+3)-40)) = 0; negatif öneri oluşmuyor (T26).
- [x] Bugünkü hareketler hariç tutuluyor, işlemsiz günler paydaya dahil ve izleme başlangıcı ayrı kayıttan okunuyor; kısa geçmiş tam 30 gün sayılmıyor (T27).
- [x] Verisizlik, sıfır çıkış ve yeterli stok için yanlış sayısal kesinlik gösterilmiyor.
- [x] Sayım düzeltmeleri ve açılış stoğu normal talep sayılmıyor.

## Dört kalite odağı

- Güvenlik: Hesaplama kullanıcının yetkili verisi üzerinde.
- Performans ve hız: Tek toplama sorgusu ve saf hesaplama.
- Kullanıcı deneyimi: Sonuç yanında gerekçe ve veri yeterliliği var.
- Ön yüz kalitesi: Uyarı önceliği belirgin, renk tek başına kullanılmıyor.

## Kapsam sınırı

Bu özelliği ML modeli veya kesin satış tahmini diye sunma; LLM API ekleme.

## Öğrenme kontrolü

Hareketli ortalamaya dayanan öneri ile eğitilmiş makine öğrenmesi modeli arasındaki fark nedir?

## Bu fazı yeni sohbette başlat

[Başlangıç promptu](../prompts/faz-12-baslat.txt)

## Kapanış ve devir

docs/devir/faz-12.md, DURUM.md, ROADMAP.md ve bu dosyanın Teknik durum/TODO alanlarını gerçek sonuçla güncelle. Başarıda prompts/faz-13-baslat.txt dosyasının TAM içeriğini yeni sohbet için kod bloğunda ver ve dur. Öğretmen onayı ayrıca kaydedilir. Engel varsa aynı fazın devam promptu verilir.
