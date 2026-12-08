# B - Proje makalesi ve kapsam

- Numaralı geliştirme fazı: Hayır
- Teknik durum: TAMAMLANDI — belge ve kapsam kontrolleri tamamlandı.
- Danışman değerlendirmesi: INCELENMEDI
- Öğrenciyle gözden geçirme / sözlü anlatım: BEKLİYOR; gözlem yapılmadı.
- Son güncelleme: 8 Aralık 2026.

## Hedef

StockMind'in hangi problemi, kim için ve hangi sınırlar içinde çözeceğini açıklamak.

## Ön koşul ve okunacaklar

DURUM.md ve docs/devir/asama-A.md içindeki A sonucunu kontrol et.

- PROJE_MAKALESI.md
- docs/IS_KURALLARI.md

## Yapılacaklar

- [x] PROJE_MAKALESI.md taslağını iş kurallarıyla karşılaştır; problem, hedef kullanıcı, amaç, mimari ve kazanımları açıklaştır.
- [x] İlk sürümü tek işletme, tek depo, tek yetkili yönetici ve adet bazlı tamsayı stokla sınırla.
- [x] Ürün/kategori, stok hareketi, filtreleme, CSV raporu, gösterge paneli ve açıklanabilir önerileri gereksinim olarak kaydet.
- [x] Stok çıkışını satış, stok değerini kâr, kural tabanlı öneriyi eğitilmiş model diye adlandırma.
- [x] Gerçek kullanıcı araştırması veya ölçülmüş verimlilik sonucu yapılmadıysa varmış gibi yazma.
- [ ] Öğrenciyle metni birlikte gözden geçir; öğrencinin kendi anlatımını ayrıca kaydet. BEKLİYOR.

## Kabul ölçütleri

- [x] Makale problem, hedef kitle, çözüm mimarisi, kapsam, beklenen kazanımlar ve sınırlılıkları içeriyor.
- [x] En az üç temel kullanıcı senaryosu ve kapsam dışı işler belirli: altı senaryo ve dokuz işlevsel gereksinim kaydedildi.
- [ ] Öğrenci projeyi yaklaşık bir dakikada kendi cümleleriyle anlatabiliyor. BEKLİYOR; bu gözlem gerçekleşmedi.

Teknik tamamlanma belge içeriği, tutarlılık ve gerçek Git kaydını kapsar. Öğrenciyle inceleme, sözlü anlatım ve danışman değerlendirmesi ayrı açık maddelerdir; teknik sonuç bunların yapıldığını göstermez.

## Gerçek sonuç

Makaleye gereksinim/senaryo tabloları ve planlanan mimari şeması eklendi. Atomik stok hareketi, tekrar gönderim, arşivli ürün, gerekçeli düzeltme, CSV filtre kapsamı ve 30 günlük analiz sınırları iş kurallarıyla karşılaştırıldı. Sayısal örneklerin aritmetiği ve belge bağlantıları kontrol edildi; dört resmî mimari kaynak incelendi. Kesin sürüm seçilmedi, uygulama testi çalıştırılmadı.

Makale ve kaynak doğrulama kaydı `cb1246b6fed7f5591c7135bd5f6b80de50864498` commit'iyle GitHub main dalına gönderildi; uzak commit yerel kopyayla eşleşti. Ayrıntılı kanıt: [B devir kaydı](../docs/devir/asama-B.md).

## Kapsam sınırı

Makaledeki planları tamamlanmış ürün sonucu gibi yazma; yeni özellik ekleme.

## Başlangıç

[B başlangıç promptu](../prompts/asama-B-baslat.txt)

## Kapanış

Gerçek sonucu docs/devir/asama-B.md içine yaz; DURUM.md, ROADMAP.md ve bu aşamanın durum/TODO alanlarını güncelle. Başarıda prompts/asama-C-baslat.txt dosyasının TAM içeriğini kopyalanabilir kod bloğunda ver; sonraki işi kendiliğinden başlatma. Engel varsa aynı aşamaya devam komutu ver. Öğretmen onayını teknik sonuçtan ayrı tut.
