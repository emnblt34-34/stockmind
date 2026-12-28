# Faz 11 - Kontrol paneli ve grafikler

- Resmî değerlendirme: D
- Teknik durum: TAMAMLANDI — gerçek yerel kapsam ([devir](../docs/devir/faz-11.md))
- Danışman değerlendirmesi: INCELENMEDI

## Hedef

Gerçek kayıtları anlaşılır özetlere ve grafiklere dönüştürmek.

## Ön koşul ve okunacaklar

Önceki çalışma noktasını docs/devir/faz-10.md dosyasından doğrula. Önceki faz teknik olarak tamamlanmadıysa yeni fazı başlatma.

AGENTS.md ve DURUM.md yanında yalnız gerekli belgeler:

- docs/IS_KURALLARI.md
- docs/TEST_PLANI.md

## Yapılacaklar

- [x] Aktif ürün sayısı, eldeki toplam adet ve kritik ürün sayısı kartlarını oluştur.
- [x] Seçilen dönemde günlük normal giriş/çıkış grafiği ve en fazla çıkış yapılan ürün listesini ekle.
- [x] Grafiklerin veri kaynağını gerçek veritabanı sorgularına bağla; tasarımda kalan örnek sayıları kaldır.
- [x] Stok değeri gösterilecekse tanımlı birim maliyetle basit tahmin olduğunu belirt; kâr/ciro hesabı ekleme. (Birim maliyet alanı yok; stok değeri gösterilmedi.)
- [x] Grafiklere erişilebilir metin özeti veya tablo eşliği ekle.

## Kabul ölçütleri

- [x] Kartlar ve grafikler küçük bir örnek veri üzerinden elle hesaplanan sonuçla eşleşiyor.
- [x] Sıfır kayıt ve yalnız giriş bulunan dönem hata üretmiyor.
- [x] Yeni hareket sonrası panel tutarlı şekilde güncelleniyor.
- [x] Kritik stok sınırı mevcut stok <= minimum stok olarak uygulanıyor.

## Dört kalite odağı

- Güvenlik: Panel verileri aynı erişim kurallarına tabi.
- Performans ve hız: Özet sorgular gereksiz tam liste indirmiyor.
- Kullanıcı deneyimi: Ölçüt adı, dönem ve birim görünür.
- Ön yüz kalitesi: Grafik renkleri ve etiketler okunabilir.

## Kapsam sınırı

İşletme verimliliğinde kanıtlanmamış yüzde iyileşme veya gerçek zaman garantisi yazma.

## Öğrenme kontrolü

Stok çıkış miktarı neden otomatik olarak satış geliri anlamına gelmez?

## Bu fazı yeni sohbette başlat

[Başlangıç promptu](../prompts/faz-11-baslat.txt)

## Kapanış ve devir

docs/devir/faz-11.md, DURUM.md, ROADMAP.md ve bu dosyanın Teknik durum/TODO alanlarını gerçek sonuçla güncelle. Başarıda prompts/faz-12-baslat.txt dosyasının TAM içeriğini yeni sohbet için kod bloğunda ver ve dur. Öğretmen onayı ayrıca kaydedilir. Engel varsa aynı fazın devam promptu verilir.
