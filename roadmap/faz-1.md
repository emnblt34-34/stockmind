# Faz 1 - Stitch tasarımı ve kullanıcı akışları

- Resmî değerlendirme: D
- Teknik durum: TAMAMLANDI
- Danışman değerlendirmesi: INCELENMEDI

## Hedef

Kodlama öncesinde gerekli ekranları ve ortak tasarım kurallarını seçmek.

## Ön koşul ve okunacaklar

DURUM.md içindeki A, B ve C hazırlıklarının teknik durumunu ve docs/devir/asama-C.md kaydını kontrol et. Hazırlık tamamlanmadıysa D'yi başlatma; somut eksikleri bildir.

AGENTS.md ve DURUM.md yanında yalnız gerekli belgeler:

- prompts/STITCH_PROMPTU.md
- docs/KALITE_ILKELERI.md

## Yapılacaklar

- [x] Stitch promptunu kullanarak giriş, panel, ürün listesi, ürün formu, stok hareketi ve analiz ekranlarını üret. Kullanıcının mevcut Stitch dışa aktarımı istem kapsamıyla karşılaştırılarak kullanıldı; bu oturumda Stitch'e yeni üretim komutu gönderilmedi.
- [x] Bir tasarım yönü seç; masaüstü ve dar ekran örneklerini incele. 1440/768/390 px görseller ve 320 px taşma ölçümleri kayıtlı.
- [x] Boş, yükleniyor, hata, başarılı işlem, yetersiz stok ve erişim reddi durumlarını tasarımda göster. Gerçek HTML durumları açıldı ve PNG'ler incelendi.
- [x] Seçilen ekranları ve mümkünse DESIGN.md dışa aktarımını docs/tasarim altında sakla; araç erişimi yoksa bunu engel olarak kaydet. İlk erişim engeli kullanıcı ZIP'iyle giderildi; kaynak manifesti ve gerçek DESIGN.md saklandı.
- [x] Türkçe etiketler, stok miktarı, birim ve tarih gösteriminde tutarlı tasarım kararları oluştur. [Seçilen ortak kararlar](../docs/tasarim/TASARIM_KARARLARI.md).

15 Aralık 2026 gerçek sonuç: A/B/C ön koşulları doğrulandı. Kullanıcının ZIP'indeki 12 HTML ve tasarım sistemi belgesi incelendi; tedarik günü, mobil gerekçe, analiz/işlem metinleri ve ortak kontroller düzeltildi. Altı ekran seçildi, 19 PNG kaydedildi. [Ekran/akış kaydı](../docs/tasarim/EKRAN_AKISLARI.md), [galeri](../docs/tasarim/index.html).

## Kabul ölçütleri

- [x] Altı temel ekran veya aynı ihtiyacı karşılayan ekran akışları seçilmiş. E01–E06 gerçek dosyalarla eşlendi.
- [x] Ürün bulma -> stok çıkışı -> sonuç akışı tasarımdan izlenebiliyor. SM-1001 araması, satırdan hareket ekranına bağlantı ve örnek sonuç durumları tarayıcıda yürütüldü.
- [x] Tasarım görüntüleri/bağlantısı ve tasarım kararları depoda kayıtlı. [Kaynaklar ve görüntüler](../docs/tasarim/README.md), DESIGN.md, manifest ve kararlar mevcut.

Kabul ölçütleri tasarım düzeyinde karşılandı. Durum seçicileri sentetik örneklerdir; uygulama stok/yetki/CSV testi değildir. Teknik durum TAMAMLANDI; Faz 2 yalnız yeni sohbette. [Devir kaydı](../docs/devir/faz-1.md).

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
