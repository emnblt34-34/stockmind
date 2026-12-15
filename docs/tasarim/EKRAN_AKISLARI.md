# Faz 1 ekranları ve kullanıcı akışları

15 Aralık 2026'da kullanıcı ZIP'indeki gerçek Stitch çıktıları incelendi; altı temel ekran ve ortak durum sayfası seçildi. E01–E06 bu belgenin kimlikleridir, Stitch ekran kimliği değildir. [Galeri](index.html), [kaynak manifesti](stitch/kaynak.json), [tasarım kararları](TASARIM_KARARLARI.md).

## Seçilen ekranlar

| Kod | İçerik ve ana eylem | Gerçek tasarım kanıtı |
|---|---|---|
| E01 — Giriş | E-posta/şifre, giriş, hata, yükleniyor, erişim reddi ve oturum sonu | [Giriş](stitch/giris.html), [dar ekran erişim reddi](goruntuler/giris-erisim-reddi-mobil.png) |
| E02 — Kontrol paneli | Aktif ürün, toplam adet, kritik ürün; son hareketler ve günlük giriş/çıkış | [Masaüstü](goruntuler/panel.png), [tablet](goruntuler/panel-tablet.png), [mobil](goruntuler/panel-mobil.png) |
| E03 — Ürün listesi | Ad/SKU arama, kategori/durum, mevcut/minimum stok, işlem eylemleri ve sayfalama | [Masaüstü](goruntuler/urunler.png), [mobil](goruntuler/urunler-mobil.png) |
| E04 — Ürün formu | Ürün/SKU/kategori, minimum stok, tedarik/güvenlik günü; stok salt okunur | [Düzenleme](goruntuler/urun-formu.png), [alan hataları](goruntuler/urun-formu-hata.png) |
| E05 — Stok hareketleri | Ürün/tür/adet/gerekçe, önizleme, kalıcı sonuç ve değiştirilemeyen geçmiş | [Masaüstü](goruntuler/hareketler.png), [mobil](goruntuler/hareketler-mobil.png) |
| E06 — Analiz | Kritik stok, yeterlilik günü, gerekçeli öneri, dönem/filtre ve CSV eylemi | [Masaüstü](goruntuler/analiz.png), [mobil](goruntuler/analiz-mobil.png) |

## Ürün bulma → stok çıkışı → sonuç

```mermaid
flowchart TD
    A["E01: Giriş"] --> B{"Oturum ve izin"}
    B -->|Yok| C["Giriş gereksinimi / erişim reddi"]
    B -->|Var| D["E02: Kontrol paneli"]
    D --> E["E03: Ad veya SKU ile ürün bul"]
    E --> F["E05: Stok çıkışı; ürün, adet ve özet"]
    F --> G["Kaydediliyor; gönderim kapalı"]
    G --> H{"Sonuç"}
    H -->|Başarı| I["Önceki/yeni stok; hareket geçmişi"]
    H -->|Yetersiz stok| J["Ret metni; miktarı düzelt"]
    H -->|Yanıt yok| K["Sonuç belirsiz; geçmişi kontrol et"]
    H -->|Oturum kaybı| C
    J --> F
```

Galeri ve tasarım dosyalarında yürütülen bölüm: E03'te **SM-1001** yazıldı; **Kablosuz Mouse / 20 adet** satırının “Stok çıkışı yap” eylemi E05'e geçti. Formda miktar **7**, tahmini sonuç **13** görüldü. Durum seçicileriyle kaydediliyor, başarı, yetersiz stok ve belirsiz sonuç ayrı ayrı açıldı. Gerçek gönderim yapılmadı; durum seçicileri bir prototip senaryosudur.

Başarı örneğinde 7 adet normal çıkış ve yeni stok 13 gösterilir; eski gönderim düğmesi kapalıdır. Yetersiz stok ayrı örneğinde HDMI Kablo 5 adet, istek 8 adet; ürün seçimi, özet ve ret metni tutarlıdır. Belirsiz sonuçta başarı/başarısızlık iddiası yerine doğrulama gereksinimi görünür. Aynı işlem kimliğinin sunucu/DB davranışı bu tasarımda sınanmaz.

## Diğer akış kararları

| Senaryo | Ekran geçişi ve kural |
|---|---|
| S01 — Ürün ve açılış | E03 → E04 ürün kaydı → E05 Açılış hareketi. Bakiye ürün formundan düzenlenmez. |
| Kategori | Ürün alanındaki basit kategori liste/formu; bağlı ürün varken ilişkiyi bozan silme reddedilir. |
| S04 — Sayım farkı | E05 yeni Düzeltme girişi/çıkışı; pozitif miktar ve gerekçe; eski hareket korunur. Mobil gerekçe tasarımda eklendi. |
| S05 — Geçmiş/rapor | E05 ürün/tür/tarih; E06 analiz filtreleri ve CSV. Rapor tüm filtre sonucunu kapsar, yalnız açık sayfayı değil. |
| S06 — Kritik/öneri | E02 kritik özet → E03 ürün → E06 açıklama. Mevcut stok eşikle eşitse de kritik. |
| Arşivleme | E03/E04 arşivli durum; geçmiş korunur, yeni hareket engellenir. |
| Oturum kaybı | Yeniden giriş, güncel yetki/stoğu tekrar okuma; bekleyen işlem kendiliğinden gönderilmez. |

Bu tablodaki iş kuralı geçişlerinin tamamı çalışan uygulama olarak denenmedi. [Makalenin S01–S06 senaryoları](../../PROJE_MAKALESI.md) ve [iş kuralları](../IS_KURALLARI.md) geliştirmede esas alınır.

## Durumların görsel karşılığı

| Durum | Kanıt / sınır |
|---|---|
| Boş liste / sonuç bulunamadı | [Ortak durumlar](goruntuler/durumlar.png): ilk ürün eylemi ve filtre temizleme |
| Yükleniyor / genel okuma hatası | Aynı durum sayfasında yer tutucu, açık metin ve tekrar dene |
| Alan hatası | [Ürün formu](goruntuler/urun-formu-hata.png): boş ad, tekrar SKU, negatif eşik/gün örnekleri |
| Çift gönderim görünümü | [Kaydediliyor](goruntuler/hareket-loading.png): kilitli gönderim; DB tekrar kimliği testi değildir |
| Başarı | [Stok sonucu](goruntuler/hareket-success.png): kalıcı metin ve önceki/yeni stok |
| Yetersiz stok | [Ret](goruntuler/hareket-insufficient.png): mevcut/istenen adet ve kaydedilmedi metni |
| Yanıt belirsiz | [Belirsiz sonuç](goruntuler/hareket-unknown.png): kesin bakiye iddiası yok |
| Erişim reddi | [Dar ekran](goruntuler/giris-erisim-reddi-mobil.png): metin ve ikon, korunan veri yok |
| Oturum sonu / hatalı giriş | [Giriş HTML'i](stitch/giris.html) bu durumları içerir; ayrı PNG yakalanmadı |
| Arşivli ürün | [Ürün listesi](goruntuler/urunler.png): kapalı hareket eylemleri ve açıklamaları |
| Kısa geçmiş / sıfır normal çıkış | [Analiz](goruntuler/analiz.png): gerekçe, öneri/yeterlilik yerine — veya hesaplanamadı |
| Gerekçeli mobil düzeltme | [Örnek](goruntuler/hareket-mobil-duzeltme.png): tür, miktar ve demo gerekçe |
| İşlem kimliği çakışması / CSV sonucu | Tasarım kararlarında davranış tanımlı; gerçek işlem/CSV veya ayrı görsel durum doğrulanmadı |

## İnceleme sonucu

- [x] Altı ekran kaynak dosyaları ve PNG kanıtlarıyla eşleştirildi.
- [x] Açık zemin, tipografi, tablo/kart, buton ve boşluk yönü masaüstü/dar ekranda karşılaştırıldı.
- [x] 1440/768/390 px örnekler açıldı; dört mobil ekran, giriş ve ürün formunda 320 px sayfa taşması ölçüldü.
- [x] Gerekli boş/yükleniyor/hata/başarı/yetersiz stok/erişim reddi durumları görüldü.
- [x] Ürün bulma → çıkış → örnek sonuç akışı yerel tasarımda izlendi.
- [x] Tab odağı ve mobil menünün Escape ile kapanıp odağı geri vermesi denendi; tüm klavye yolları/ekran okuyucu denenmedi.
- [x] DESIGN.md, kaynak özetleri, 19 PNG ve gerçek [tarayıcı sonuçları](inceleme-sonuclari.json) kaydedildi.

[TEST_PLANI.md](../TEST_PLANI.md) içindeki uygulama kontrolleri T01–T27 bu tasarım incelemesiyle başarılı sayılmaz.
