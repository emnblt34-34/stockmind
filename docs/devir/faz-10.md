# D Faz 10 devir kaydı

- Ana aşama: **D — DEVAM_EDIYOR**.
- D faz numarası: **10 — TAMAMLANDI, gerçek yerel kapsam**.
- Tarih: 28 Aralık 2026, Europe/Istanbul.
- Danışman değerlendirmesi: **INCELENMEDI**; öğrenci cevabı bekleniyor.
- Araç/model: Claude Code (Claude Opus 5.6), PowerShell, Git Bash, Python, Node/npm, PostgreSQL 17.12, Playwright/Edge, Vitest, Biome, TypeScript, Git. Alt ajan kullanılmadı.

## Yapılanlar

| Dosya/grup | Sonuç |
|---|---|
| `supabase/migrations/20261228040000_list_search.sql` | Aramanın ortak metin biçimi: `search_text`. Yeni tablo veya indeks yok. |
| `src/lib/lists/params.ts` | Adresten sayfa, gün ve değer okuma; bağlantı üretme. |
| `src/lib/products/filter.ts`, `src/lib/movements/filter.ts` | Filtreleri ayrıştırma, Türkçe hata ve etkin filtre metinleri. |
| `src/lib/products/data.ts`, `src/lib/movements/data.ts` | Filtre, sayım ve sayfayı tek sorguda okuyan `listProducts` ve `listMovements`. |
| `src/components/lists/` | Ortak filtre formu, etkin filtreler, sayfalama, yükleniyor/boş/hata durumları. |
| `product-list.tsx`, `movement-history.tsx`, iki sayfa, `product-table.tsx`, `field.tsx`, `globals.css` | Listelerin yeni ekranları ve stok durumu etiketi. |
| `scripts/check-lists.mjs`, `local-test.ps1`, `local-auth.ps1` | T12 kabul paketi: `TestLists`. |
| `check-products.mjs`, `check-movements.mjs` | Değişen üç ekran metni güncellendi; kontroller aynı kaldı. |

Yeni npm paketi eklenmedi.

## Kararlar

- **Filtre adreste durur:** Yenileme ve geri düğmesi filtreyi korur. Süzme veritabanında yapılır; tarayıcıya yalnız açık sayfanın 25 satırı gelir.
- **Kararlı sıra:** Ürünler ad ve `id`, hareketler saat ve `id` ile sıralanır. Eşit adlı veya eşit saatli kayıtların yeri böylece değişmez.
- **Hareket sayfaları sabitlenir:** Kayıt formu aynı ekrandadır. İki sayfa arasında kaydedilen hareket bir satırı sonraki sayfada yineletirdi. Sayfa bağlantıları listenin en yeni kaydını taşır; sonradan gelenler “yeni hareket” olarak bildirilir.
- **Tarih:** Kullanıcı ilk ve son günü seçer, ikisi de listeye girer. Sorgu bunu Türkiye saatiyle “ilk gün 00:00 dahil, son günün ertesi 00:00 hariç” aralığına çevirir.
- **Geçersiz filtre:** Ters tarih veya bilinmeyen değer yok sayılmaz. Alanın yanında hata çıkar ve liste gösterilmez.
- **Arama:** Büyük/küçük harf ve Türkçe karakter farkı aranmaz: `kulaklik`, “Kulaklık” ürününü bulur. `%` ve `_` sıradan karakterdir.
- **Kritik stok:** Mevcut stok minimuma eşit veya altındaysa kritiktir. Arşivli ürün sayılmaz.
- **Önceki/yeni stok:** Filtreden bağımsız hesaplanır; süzülmüş listede de gerçek değerdir.
- **İndeks:** Hareketlerde Faz 3 indeksleri kullanıldı. Ürünler için `(arşiv, ad, id)` indeksi denendi; ilk sayfa 4,2 ms yerine 4,6 ms sürdü, eklenmedi.

## Gerçek doğrulama

Hepsi üretim derlemesi, gerçek PostgreSQL ve ayrı test ortamında çalıştı. Beklenen satırlar uygulamanın sorgusuyla değil, tablo dökümünden ayrıca hesaplandı.

| Kontrol | Sonuç |
|---|---|
| T12 kabulü | **19 kontrol** geçti: [kanıt](../dogrulama/faz-10/liste-sonuclar.json). |
| Arama ve ürün filtreleri | 20 arama ve 6 filtre birleşimi örnek veriyle eşleşti; stok = minimum kritik, arşivli ürün değil. |
| Sayfalama | 60 eşit adlı ürün ve aynı saatli 60 hareketle bütün sayfalar gezildi; eksik veya yinelenen satır yok. |
| Araya giren kayıt | Sayfa 1 ile 2 arasında iki, sayfa 2'de formla bir hareket kaydedildi; sayfalar kaymadı. |
| Tarih sınırı | 23:59:59.999999 ve 00:00 kayıtları doğru güne düştü. Bilgisayar New York saatindeydi; Türkiye'nin UTC+2 olduğu Ocak 2015 de denendi. |
| Boş/geçersiz aralık | Boş tarih filtre sayılmadı; kayıtsız gün “Sonuç bulunamadı” gösterdi; ters ve geçersiz tarih reddedildi. |
| Erişim | Oturumsuz, izinsiz ve izni kaldırılmış istekler filtreli adreslerde veri görmedi. |
| Form | Filtrelemek yarım kalan hareket formunu silmedi. |
| Görünüm ve klavye | 1440, 1024, 768, 390 ve 320 px'te en uzun metinlerle taşma yok; kontroller en az 44 px. Ürün filtresi yalnız klavyeyle uygulandı. |
| Hız | 5.000 ürün ve 20.000 hareketle ürün sayfası 15–31 ms, hareket sayfası 139–166 ms (altışar yerel istek). Hareket sorgusunun kendisi ayrı ölçümde 4–36 ms sürdü. |
| Önceki fazların tekrarı | Hareket [55](../dogrulama/faz-10/hareket-tekrar-sonuclar.json), ürün [24](../dogrulama/faz-10/urun-tekrar-sonuclar.json), T24 [18](../dogrulama/faz-10/kategori-tekrar-sonuclar.json), T01–T02 [25](../dogrulama/faz-10/giris-tekrar-sonuclar.json) kontrol geçti. |
| Birim testi | 107 test geçti. |
| Kalite | lint, typecheck, build ve `check:versions` ayrı ayrı geçti. |
| Geliştirme DB'si | Yeni migration uygulandı. |

Sorgu planı ve indeks karşılaştırması tek seferlik ölçümdür; kabul paketinde tekrarlanmaz.

Görüntüler: [ürünler](../dogrulama/faz-10/urunler-1440.png), [ürünler 320 px](../dogrulama/faz-10/urunler-320.png), [hareketler](../dogrulama/faz-10/hareketler-1440.png), [768 px](../dogrulama/faz-10/hareketler-768.png), [320 px](../dogrulama/faz-10/hareketler-320.png), [tarih hatası](../dogrulama/faz-10/tarih-hata-1440.png), [sonuç yok](../dogrulama/faz-10/sonuc-yok-320.png). E-postalar rastgele üretilmiş test hesaplarıdır.

## Kalan sınırlar

- Ürün sayfaları sabitlenmez: gezinirken ürün eklenir, adı değişir veya arşivlenirse bir satır kayabilir.
- Aynı milisaniyelerde kaydedilen iki farklı ürünün hareketi, liste tam o anda açılırsa listeye sonradan girebilir. Yenileme düzeltir.
- Hareket ekranındaki iki ürün listesi bütün ürünleri içerir. 5.000 üründe sayfa süresinin çoğu buna gider; Faz 14'te değerlendirilebilir.
- Build, `src/lib/local/config.ts` için dosya izleme uyarısı vermeyi sürdürüyor; E'de ele alınmalı.
- Kalıcı yönetici hesabı henüz yok; kullanıcı kuracak.
- Supabase/uzak DB, ekran okuyucu ve Edge dışındaki tarayıcılar denenmedi.

## Sonraki fazlar için not

Panel (Faz 11) kritik ürünleri `/urunler?stok=kritik` adresine bağlayabilir; sayı aynı kuralla, arşivliler hariç hesaplanmalıdır. CSV (Faz 13) aynı filtre ayrıştırıcılarını ve `movements/data.ts` içindeki `MATCHES` koşulunu kullanmalıdır.

## Git kaydı

Başlangıç: `b74a37d`, main, temiz çalışma ağacı. İçerik commit'i: **`ec278df7e9ee4d1f7160b024901fad0a5da01fc4`**, 47 dosya. `git push origin main` başarılı; uzak kimlik eşleşti. Bu bilgi ayrı kapanış commit'inde tutulur.

## Anlama sorusu ve sonraki iş

**Sayfalama ve kararlı sıralama neden birlikte önemlidir?** Öğrenci cevabı bekleniyor.

Sonraki iş yalnız yeni sohbette [D Faz 11 komutudur](../../prompts/faz-11-baslat.txt).
