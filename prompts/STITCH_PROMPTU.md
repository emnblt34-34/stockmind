# Stitch arayüz promptu

Bu metin D'nin 1. fazında kullanılacak. Bugün uygulama tasarımının üretildiği anlamına gelmez.

```text
StockMind isimli Türkçe bir stok yönetimi web uygulamasının arayüzünü tasarla.

Hedef kullanıcı: küçük işletmede ürün ve stok takibi yapan yönetici.
Kapsam: tek işletme, tek depo, adet bazlı ürünler.
Amaç: ürün bulmayı, stok giriş-çıkışı yapmayı ve kritik stokları anlamayı kolaylaştırmak.

Tek ve tutarlı bir tasarım sistemi oluştur. Önce ana kontrol paneli ve
ürün tablosunu tasarla; seçilen dili diğer ekranlara uygula.

Gerekli ekranlar:
1. Giriş.
2. Kontrol paneli: aktif ürün sayısı, toplam adet, kritik ürün sayısı,
   son hareketler ve günlük giriş/çıkış grafiği.
3. Ürün listesi: ürün adı, SKU, kategori, mevcut stok, minimum stok,
   durum; arama, filtre ve sayfalama.
4. Ürün ekleme/düzenleme formu. Mevcut stok serbestçe düzenlenmesin.
5. Stok hareketi formu/listesi: ürün, giriş/çıkış/düzeltme türü,
   adet, açıklama ve işlem sonucu.
6. Analiz: kritik ürünler, yaklaşık stok yeterlilik günü ve gerekçeli
   sipariş önerisi; filtre ve CSV dışa aktarma.

Görsel yön:
Açık zemin, koyu lacivert metin ve ölçülü yeşil vurgu kullan.
Veri tabloları rahat okunmalı. Tutarlı tipografi, boşluk ve sade kartlar
kullan. Ağır animasyon, büyük dekoratif görsel, 3D maskot ve pazarlama
açılış sayfası ekleme. Bu bir günlük iş yönetimi arayüzü.

Masaüstü ve dar ekran görünümü tasarla.
Boş liste, yükleniyor, doğrulama hatası, işlem başarılı, yetersiz stok,
oturum gereksinimi ve analiz için yetersiz veri durumlarını göster.
Renk dışında metin ve ikon da kullan. Form etiketleri, klavye odağı
ve kontrast belirgin olsun. Bütün kullanıcı metinleri Türkçe olsun.

Örnek ürünler ve sayılar yalnız sentetik demo verisi olsun.
Stok çıkışlarını satış, stok değerini kâr diye etiketleme.
Akıllı önerinin basit geçmiş ortalamasından geldiğini açıklayan alan koy.

Sonuçta ortak bileşenleri, renkleri, tipografiyi ve aralıkları tanımla.
Mümkünse DESIGN.md ve seçilen ekran çıktılarıyla geliştiriciye aktarılabilir
bir tasarım üret. Kullanıcı girişinden stok işlem sonucuna uzanan akışı göster.
```

## Tasarımı aldıktan sonra

Seçilen çıktıları docs/tasarim altında tut. Stitch'in sunduğu aktarım seçeneklerini o anki arayüzden doğrula; alınamayan çıktıyı varmış gibi kaydetme. Tasarım veya ön yüz kodu, veritabanı/yetki/işlem doğruluğu testinin yerine geçmez.
