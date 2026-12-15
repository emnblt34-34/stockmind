# Faz 1 tasarım çıktıları

**Teknik durum: TAMAMLANDI.** Kullanıcının sağladığı Stitch ZIP'inden altı temel ekranı kapsayan 12 HTML ve bir tasarım sistemi belgesi alındı; yerel tasarım düzeltmeleri yapıldı ve tarayıcıda incelendi. Bu seçim teknik tasarım kararıdır; öğretmen onayı değildir.

İncelemeye [ekran galerisi ve akıştan](index.html) başlayın. [Ortak tasarım kararları](TASARIM_KARARLARI.md), [ekran/akış kaydı](EKRAN_AKISLARI.md) ve [devir kaydı](../devir/faz-1.md) uygulama öncesi başvuru kaynaklarıdır.

## Kaynak ve aktarım

- Kaynak proje: [Stitch](https://stitch.google.com/projects/1681369928393609046). Bağlantı bu oturumda Google girişine yönlendi. Kullanıcı İndirilenler'deki ZIP'i belirttikten sonra dışa aktarım üzerinden çalışıldı; erişim engeli bu faz için giderildi.
- Arşiv: `stitch_stockmind_saas_stok_y_netimi_ui.zip`, 63.235 bayt; SHA-256 `1b573445617f7be79171fed4fa2c018adae268f44cd79b8167cb77957d40cf15`. CRC kontrolü geçti. İndirilen asıl ZIP değiştirilmedi.
- [DESIGN.md](stitch/DESIGN.md), arşivdeki `stockmind_tasar_m_sistemi.md` dosyasının byte olarak aynı, adı sadeleştirilmiş kopyasıdır. Belgede anılan `components/` dosyaları ZIP'te yoktur; varmış gibi kullanılmaz.
- [Kaynak manifesti](stitch/kaynak.json) arşiv yollarını, kaynak ve incelenmiş kopya özetlerini içerir. HTML'ler düzeltilmiş türevlerdir; ham Stitch çıktısı diye sunulmaz. `inceleme.css` ve `inceleme.js` bu fazdaki yerel tasarım ekleridir.
- HTML önizlemeleri Tailwind/Google Fonts CDN'leri için ağ gerektirir. Bunlar uygulamanın paket/sürüm kararları değildir. Ağ gerektirmeyen PNG görüntüleri de depoda bulunur.

## Seçilen ekranlar

| Ekran | Tasarım dosyası | İncelenen görüntü |
|---|---|---|
| Giriş | [HTML](stitch/giris.html) | [Masaüstü](goruntuler/giris.png), [dar ekranda erişim reddi](goruntuler/giris-erisim-reddi-mobil.png) |
| Kontrol paneli | [HTML](stitch/panel.html), [tablet](stitch/panel-tablet.html), [mobil](stitch/panel-mobil.html) | [Masaüstü](goruntuler/panel.png), [768 px](goruntuler/panel-tablet.png), [390 px](goruntuler/panel-mobil.png) |
| Ürün listesi | [HTML](stitch/urunler.html), [mobil](stitch/urunler-mobil.html) | [Masaüstü](goruntuler/urunler.png), [390 px](goruntuler/urunler-mobil.png) |
| Ürün formu | [HTML](stitch/urun-formu.html) | [Düzenleme](goruntuler/urun-formu.png), [alan hataları](goruntuler/urun-formu-hata.png) |
| Stok hareketleri | [HTML](stitch/hareketler.html), [mobil](stitch/hareketler-mobil.html) | [Masaüstü](goruntuler/hareketler.png), [390 px](goruntuler/hareketler-mobil.png), [gerekçeli düzeltme](goruntuler/hareket-mobil-duzeltme.png) |
| Analiz | [HTML](stitch/analiz.html), [mobil](stitch/analiz-mobil.html) | [Masaüstü](goruntuler/analiz.png), [390 px](goruntuler/analiz-mobil.png) |
| Ortak durumlar | [HTML](stitch/durumlar.html) | [Boş, yükleniyor, hata](goruntuler/durumlar.png) |

Stok akışındaki durumlar: [kaydediliyor](goruntuler/hareket-loading.png), [başarı](goruntuler/hareket-success.png), [yetersiz stok](goruntuler/hareket-insufficient.png), [sonuç belirsiz](goruntuler/hareket-unknown.png).

## Gerçek doğrulama ve sınır

19 PNG üretildi ve görsel olarak incelendi. 1440 px masaüstü, 768 px tablet, 390 px mobil görünümler açıldı; dört mobil ekran, giriş ve ürün formu ayrıca 320 px genişlikte sayfa taşması açısından ölçüldü. Son ölçümlerde sayfa düzeyinde yatay taşma görülmedi. [Tarayıcı sonuçları](inceleme-sonuclari.json) ölçümleri ve örnek durum kontrollerini saklar.

Galerideki ürün arama → stok çıkışı bağlantısı ve durum seçicileri tasarım gezinmesidir. Ekranlarda demo ibaresi bulunur; gerçek oturum, stok kaydı, veritabanı, analiz veya CSV işlemi yapılmaz. Filtre/sayfalama ve diğer bazı eylemler görünüm örnekleridir. Farklı durumlar tek bir canlı veri kümesinin eş zamanlı görüntüsü değildir.

Faz 2 başlatılmadı. Geliştirmede bu tasarımın iş kuralı düzeltmeleri korunacak; yetki, atomiklik ve tekrar gönderim gerçek sunucu/DB sınırında ilgili fazlarda test edilecek.
