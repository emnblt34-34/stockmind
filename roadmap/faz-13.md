# Faz 13 - CSV raporu

- Resmî değerlendirme: D
- Teknik durum: PLANLANDI
- Danışman değerlendirmesi: INCELENMEDI

## Hedef

Mevcut filtrelere uygun ve güvenli stok/hareket raporu indirmek.

## Ön koşul ve okunacaklar

Önceki çalışma noktasını docs/devir/faz-12.md dosyasından doğrula. Önceki faz teknik olarak tamamlanmadıysa yeni fazı başlatma.

AGENTS.md ve DURUM.md yanında yalnız gerekli belgeler:

- docs/IS_KURALLARI.md
- docs/TEST_PLANI.md

## Yapılacaklar

- [ ] Mevcut sorguları kullanarak CSV dışa aktarımı ekle; filtre mantığını farklı biçimde kopyalama.
- [ ] Seçili filtrelerin tüm sonuçlarını kapsa; satır sınırı varsa açıkça bildir.
- [ ] Türkçe karakter, virgül, çift tırnak ve satır sonlarını doğru kodla.
- [ ] Formül başlatabilecek hücreleri güvenli hale getir; indirmeyi yetkili yöneticiyle sınırla.
- [ ] Boş rapor ve indirme hatasını anlaşılır göster.

## Kabul ölçütleri

- [ ] CSV sütunları/satırları filtre kapsamıyla uyuşuyor.
- [ ] En az iki sayfaya yayılan filtre sonucunda CSV tüm sonuçları içeriyor; varsa satır sınırı açıkça bildiriliyor.
- [ ] Türkçe, tırnak, virgül ve satır sonu örnekleri doğru açılıyor.
- [ ] Formül benzeri hücreler güvenli; yetkisiz indirme reddediliyor.

## Dört kalite odağı

- Güvenlik: İzinli kullanıcı, sunucu doğrulaması ve veri bütünlüğü korunur.
- Performans ve hız: Gereksiz sorgu, paket ve kapsam eklenmez.
- Kullanıcı deneyimi: Türkçe, anlaşılır işlem/hata/boş durumları kullanılır.
- Ön yüz kalitesi: Ortak Stitch tasarımı ve bileşenleri izlenir.

## Kapsam sınırı

CSV/Excel içe aktarma veya yeni rapor sistemi ekleme.

## Öğrenme kontrolü

CSV hücrelerinde yalnız tırnaklama yapmak neden her riski çözmez?

## Bu fazı yeni sohbette başlat

[Başlangıç promptu](../prompts/faz-13-baslat.txt)

## Kapanış ve devir

docs/devir/faz-13.md, DURUM.md, ROADMAP.md ve bu dosyanın Teknik durum/TODO alanlarını gerçek sonuçla güncelle. Başarıda prompts/faz-14-baslat.txt dosyasının TAM içeriğini yeni sohbet için kod bloğunda ver ve dur. Öğretmen onayı ayrıca kaydedilir. Engel varsa aynı fazın devam promptu verilir.
