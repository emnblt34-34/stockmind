# Faz 1 - Stitch tasarımı ve kullanıcı akışları

- Resmî değerlendirme: D
- Teknik durum: PLANLANDI
- Danışman değerlendirmesi: INCELENMEDI

## Hedef

Kodlama öncesinde gerekli ekranları ve ortak tasarım kurallarını seçmek.

## Ön koşul ve okunacaklar

DURUM.md içindeki A, B ve C hazırlıklarının teknik durumunu ve docs/devir/asama-C.md kaydını kontrol et. Hazırlık tamamlanmadıysa D'yi başlatma; somut eksikleri bildir.

AGENTS.md ve DURUM.md yanında yalnız gerekli belgeler:

- prompts/STITCH_PROMPTU.md
- docs/KALITE_ILKELERI.md

## Yapılacaklar

- [ ] Stitch promptunu kullanarak giriş, panel, ürün listesi, ürün formu, stok hareketi ve analiz ekranlarını üret.
- [ ] Bir tasarım yönü seç; masaüstü ve dar ekran örneklerini incele.
- [ ] Boş, yükleniyor, hata, başarılı işlem, yetersiz stok ve erişim reddi durumlarını tasarımda göster.
- [ ] Seçilen ekranları ve mümkünse DESIGN.md dışa aktarımını docs/tasarim altında sakla; araç erişimi yoksa bunu engel olarak kaydet.
- [ ] Türkçe etiketler, stok miktarı, birim ve tarih gösteriminde tutarlı tasarım kararları oluştur.

## Kabul ölçütleri

- [ ] Altı temel ekran veya aynı ihtiyacı karşılayan ekran akışları seçilmiş.
- [ ] Ürün bulma -> stok çıkışı -> sonuç akışı tasarımdan izlenebiliyor.
- [ ] Tasarım görüntüleri/bağlantısı ve tasarım kararları depoda kayıtlı.

## Dört kalite odağı

- Güvenlik: Gerçek işletme veya kişisel veri Stitch'e girilmiyor.
- Performans ve hız: Ağır dekorasyon ve gereksiz animasyon yok.
- Kullanıcı deneyimi: Hata ve işlem sonucunu renk dışında metinle de anlatıyor.
- Ön yüz kalitesi: Tipografi, boşluk, tablo ve buton sistemi tutarlı.

## Kapsam sınırı

Stitch çıktısını tamamlanmış backend olarak kabul etme; yeni kapsam yaratma.

## Öğrenme kontrolü

Bir ekran tasarımı ile gerçekten çalışan stok işlemi arasındaki fark nedir?

## Bu fazı yeni sohbette başlat

[Başlangıç promptu](../prompts/faz-1-baslat.txt)

## Kapanış ve devir

docs/devir/faz-1.md, DURUM.md, ROADMAP.md ve bu dosyanın Teknik durum/TODO alanlarını gerçek sonuçla güncelle. Başarıda prompts/faz-2-baslat.txt dosyasının TAM içeriğini yeni sohbet için kod bloğunda ver ve dur. Öğretmen onayı ayrıca kaydedilir. Engel varsa aynı fazın devam promptu verilir.
