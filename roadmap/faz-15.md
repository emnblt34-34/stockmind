# Faz 15 - Yerel bütünleşik test ve uç durum kontrolü

- Resmî değerlendirme: D
- Teknik durum: PLANLANDI
- Danışman değerlendirmesi: INCELENMEDI

## Hedef

D'nin tüm geliştirme çıktılarının yerel ortamda birlikte çalıştığını doğrulamak.

## Ön koşul ve okunacaklar

Önceki çalışma noktasını docs/devir/faz-14.md dosyasından doğrula. Önceki faz teknik olarak tamamlanmadıysa yeni fazı başlatma.

AGENTS.md ve DURUM.md yanında yalnız gerekli belgeler:

- docs/TEST_PLANI.md
- docs/KALITE_ILKELERI.md

## Yapılacaklar

- [ ] Giriş -> kategori/ürün -> giriş/çıkış -> düzeltme -> panel/öneri -> CSV akışını yerelde uçtan uca dene.
- [ ] Önceki fazlardaki stok eş zamanlılığı, tekrar gönderim, yetkisiz erişim ve analiz kontrollerini kalan entegrasyon risklerine göre doğrula.
- [ ] Gerçek tür denetimi, lint ve anlamlı testleri çalıştır; kritik hataları gider.
- [ ] 15 D fazının gerçek durum/devir kayıtlarını ve Git geçmişini kontrol et; eksikleri saklama.
- [ ] D için yerel çalışırlık ve fonksiyonel/uç durum sonuçlarını raporla; E'ye devir kaydı oluştur.

## Kabul ölçütleri

- [ ] Yerel temel kullanıcı akışı başarılı.
- [ ] Kritik stok, erişim ve analiz kontrolleri geçiyor; çalıştırılmayanlar açık.
- [ ] 15 D fazının gerçek kayıtları tutarlı.
- [ ] Başarıda E başlangıç komutu veriliyor; canlı yayın veya final tamamlandı denmiyor.

## Dört kalite odağı

- Güvenlik: Yetkisiz ve tekrar istekler özellikle sınanıyor.
- Performans ve hız: Yavaş sorgu/ekran yalnız gözlenen ihtiyaç kadar iyileştiriliyor.
- Kullanıcı deneyimi: Anlaşılmaz hata metinleri düzeltiliyor.
- Ön yüz kalitesi: Tasarım ile çalışan ekran karşılaştırılıyor.

## Kapsam sınırı

Faz 16 üretme; E/F işlerini bu sohbette yapma. Başarıda E başlangıç komutunu ver.

## Öğrenme kontrolü

En önemli stok doğruluğu kuralını ve onu doğrulayan kontrolü göster.

## Bu fazı yeni sohbette başlat

[Başlangıç promptu](../prompts/faz-15-baslat.txt)

## Kapanış ve devir

docs/devir/faz-15.md, DURUM.md, ROADMAP.md ve bu dosyanın Teknik durum/TODO alanlarını gerçek sonuçla güncelle. Başarıda D'nin teknik durumunu güncelle; prompts/asama-E-baslat.txt dosyasının TAM içeriğini ver ve dur. E bu 15 fazın dışındadır. Faz 16 üretme; final teslimi tamamlandı sayma. Öğretmen onayı ayrıca kaydedilir. Engel varsa aynı fazın devam promptu verilir.
