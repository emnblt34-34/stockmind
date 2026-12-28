# Faz 7 - Açılış stoğu ve stok girişi

- Resmî değerlendirme: D
- Teknik durum: TAMAMLANDI — gerçek yerel kapsam ([devir](../docs/devir/faz-7.md))
- Danışman değerlendirmesi: INCELENMEDI

## Hedef

Stok artıran işlemler için güvenli ve izlenebilir işlem temelini kurmak.

## Ön koşul ve okunacaklar

Önceki çalışma noktasını docs/devir/faz-6.md dosyasından doğrula. Önceki faz teknik olarak tamamlanmadıysa yeni fazı başlatma.

AGENTS.md ve DURUM.md yanında yalnız gerekli belgeler:

- docs/IS_KURALLARI.md
- docs/TEST_PLANI.md

## Yapılacaklar

- [x] Açılış stoğu ve normal giriş formunu oluştur; miktarı pozitif tamsayı olarak doğrula.
- [x] Hareket ekleme ile bakiye artışını tek atomik veritabanı işlemiyle yap; ortak modülü sonraki çıkış/düzeltmeler için genişletilebilir tut.
- [x] Benzersiz işlem kimliği kullan; aynı istek tekrarında ikinci hareket oluşturma, aynı kimlik/farklı içerikte hata ver.
- [x] Hareket geçmişini atlayarak doğrudan bakiye değiştirmeyi DB izinleriyle engelle.
- [x] RPC/yükseltilmiş yetkili işlev varsa çağıran kullanıcı, EXECUTE izinleri ve search_path güvenliğini kontrol et.
- [x] Bu fazda yalnız açılış ve giriş türlerini aç; çıkış ve düzeltmeyi sonraki fazlara bırak.

## Kabul ölçütleri

- [x] Stok 0 iken 20 giriş sonucu bakiye 20 ve tek hareket.
- [x] Aynı giriş isteği tekrarlandığında ikinci artış yok.
- [x] Aynı işlem kimliği farklı içerikle gönderildiğinde çakışma hatası oluşuyor; bakiye ve hareket değişmiyor (T09).
- [x] Geçersiz miktar, arşivli ürün veya yetkisiz kullanıcı reddediliyor.
- [x] İşlem başarısız olursa bakiye ve hareket birlikte geri alınıyor.

## Dört kalite odağı

- Güvenlik: İzinli kullanıcı, sunucu doğrulaması ve veri bütünlüğü korunur.
- Performans ve hız: Gereksiz sorgu, paket ve kapsam eklenmez.
- Kullanıcı deneyimi: Türkçe, anlaşılır işlem/hata/boş durumları kullanılır.
- Ön yüz kalitesi: Ortak Stitch tasarımı ve bileşenleri izlenir.

## Kapsam sınırı

Çıkış ve düzeltme türlerini henüz açma.

## Öğrenme kontrolü

Bakiye değişip hareket kaydı yazılamazsa tutarlılığı nasıl koruruz?

## Bu fazı yeni sohbette başlat

[Başlangıç promptu](../prompts/faz-7-baslat.txt)

## Kapanış ve devir

docs/devir/faz-7.md, DURUM.md, ROADMAP.md ve bu dosyanın Teknik durum/TODO alanlarını gerçek sonuçla güncelle. Başarıda prompts/faz-8-baslat.txt dosyasının TAM içeriğini yeni sohbet için kod bloğunda ver ve dur. Öğretmen onayı ayrıca kaydedilir. Engel varsa aynı fazın devam promptu verilir.
