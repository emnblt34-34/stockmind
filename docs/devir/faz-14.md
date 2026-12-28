# D Faz 14 devir kaydı

- Ana aşama: **D — DEVAM_EDIYOR**.
- D faz numarası: **14 — TAMAMLANDI, gerçek yerel kapsam**.
- Tarih: 28 Aralık 2026, Europe/Istanbul.
- Danışman değerlendirmesi: **INCELENMEDI**; öğrenci cevabı bekleniyor.
- Araç/model: Claude Code (Claude Opus 5.6); kullanıcının isteğiyle ana sohbetten başlatılan ayrı yardımcı ajan. PowerShell, Git Bash, Python, Node/npm, PostgreSQL 17.12, Playwright/Edge, Vitest, Biome, TypeScript, Git.

## Bulunan ve düzeltilen sorunlar

| Sorun | Düzeltme |
|---|---|
| Hata ekranındaki “Tekrar dene” hiçbir şey yapmıyordu | Sayfa verisi sunucudan yeniden istenir (`page-error.tsx`). |
| Yanlış şifreden sonra e-posta da siliniyordu | E-posta alanda kalır, şifre boşalır. |
| Dar ekranda işlem önizlemesi “Hareketi kaydet” düğmesinden sonraydı | Düğme önizlemenin altına taşındı. |
| 768 px'te “Düzenle” üç satıra bölünüyordu | 1023 px ve altında tablo boşlukları daraltıldı. |
| “Önizleme” rozeti ve üst bildirim gereksizdi; 320 px'te üst çubuğu iki satır yapıyordu | İkisi de kaldırıldı. |
| İkincil metnin kontrastı sayfa zemininde 4,47; giriş alanı kenarı 1,23 | İkincil renk `#5B6B82` oldu: en düşük metin kontrastı 5,10, kontrol kenarı 4,83. |
| Metin bağlantıları 21 px, açılır başlıklar 43 px yüksekti | En az 44 px. |
| Tarih alanının takvim düğmesinde odak çizgisi görünmüyordu | Çizgi bütün alanı sarar. |
| 404, kök hata ve kök yükleniyor ekranları kenarsızdı; 404'ün başlığı “Kontrol paneli”ydi | Giriş sayfasının düzeni ve doğru başlık. |
| Çıkış mesajı hata renginde, boş durum düğmeleri sayfadan sayfaya farklıydı | Başarı rengi; ortak boş durum bileşeni. |
| Hareket ekranı 5.000 üründe aynı listeyi iki kez gönderiyor, her tuşta yeniden çiziyordu | Liste bir kez gönderilir, yazarken yeniden çizilmez. |
| Hareket raporu tek ürün için bütün ürünleri okuyordu | Yalnız filtredeki ürün okunur. |

Yeni paket veya migration yok; Dev veritabanına bir şey uygulanmadı. Stok, yetki ve tekrar gönderim kuralları değişmedi.

## Hız

5.000 ürün ve 20.000 hareketle, yerel üretim derlemesinde, başka yük yokken art arda ölçüldü. Değerler ortancadır; “sonra” iki koşunun sonucudur: [bütün ölçümler](../dogrulama/faz-14/hiz-olcumleri.json).

| Ölçüm | Önce (`9ba1552`) | Sonra |
|---|---|---|
| Hareket sayfası, sunucu yanıtı | 105,8 ms | 60,6 / 59,2 ms |
| Hareket sayfası, boyut (sıkıştırılmış) | 4,03 MB (1.029 KB) | 2,21 MB (688 KB) |
| Tarayıcıda yükleme | 375 ms | 148 / 146 ms |
| Tarayıcıda kullanıma hazır olma | 641 ms | 510 / 500 ms |
| Filtreleme | 289 ms | 188 / 184 ms |
| Açıklamaya bir harf yazma, 6 kat yavaş işlemci | 70,9 ms | 10,3 / 10,5 ms |
| Tek ürünlü hareket raporu | 28,5 ms | 17,5 / 17,6 ms |
| Filtresiz hareket raporu | 222 ms | 212 / 215 ms; belirgin kazanç yok |
| Hareket kaydetme | 197 ms | 198 / 192 ms; kazanç yok |

Panel, ürünler ve analiz sayfaları (yaklaşık 22, 16 ve 50 ms) yavaş bulunmadı, değiştirilmedi.

## Gerçek doğrulama

| Kontrol | Sonuç |
|---|---|
| T21 kabulü | **16 kontrol** geçti: [kanıt](../dogrulama/faz-14/kullanilabilirlik-sonuclar.json). |
| Klavye | Giriş, kategori, ürün, beş hareket türü, filtre, CSV ve çıkış yalnız klavyeyle tamamlandı; 1440 ve 320 px'te birer kez. |
| Ekran denetimi | 27 ekran durumu; 1440, 1024, 768, 390, 320 px ve %200 yakınlaştırma eşdeğeri 720 px. Kontrast, hedef boyu, etiket, hata bağı ve taşma ölçüldü. |
| Durumlar | Boş, sonuçsuz, yükleniyor, hata ve başarı karşılaştırıldı; veritabanı izni geri gelince “Tekrar dene” sayfayı açtı. |
| Çift gönderim | Çift tıklama ve çift Enter tek kayıt oluşturdu; aynı istek sunucuya iki kez gönderilince de tek hareket kaldı. |
| Azaltılmış hareket | Animasyon ve geçiş yok. |
| Önceki fazların tekrarı | Rapor [20](../dogrulama/faz-14/rapor-tekrar-sonuclar.json), analiz [20](../dogrulama/faz-14/analiz-tekrar-sonuclar.json), panel [18](../dogrulama/faz-14/panel-tekrar-sonuclar.json), liste [19](../dogrulama/faz-14/liste-tekrar-sonuclar.json), hareket [55](../dogrulama/faz-14/hareket-tekrar-sonuclar.json), ürün [24](../dogrulama/faz-14/urun-tekrar-sonuclar.json), T24 [18](../dogrulama/faz-14/kategori-tekrar-sonuclar.json), T01–T02 [25](../dogrulama/faz-14/giris-tekrar-sonuclar.json); toplam 199 kontrol geçti. |
| Birim testi | 178 test geçti. |
| Kalite | lint, typecheck, build ve `check:versions` geçti. |

Eski testlerde tek değişiklik: `check-analysis.mjs` ve `check-dashboard.mjs`, kaldırılan `.summary-link` sınıfı yerine `.text-link` arar. Bağlantı boyu kontrolü böylece bütün metin bağlantılarını kapsar; sınır aynı kaldı.

Görüntüler: [ürünler 768 px, önce ve sonra](../dogrulama/faz-14/urunler-768-once-sonra.png), [hareket formu 320 px, önce ve sonra](../dogrulama/faz-14/hareket-320-once-sonra.png), [panel](../dogrulama/faz-14/panel-1440.png), [hata ekranı](../dogrulama/faz-14/hata-390.png). Veriler sentetiktir.

## Kararlar

- **Stitch farkları:** Çerçeve, renkler, kartlar, rozetler ve formlar taslakla uyuşuyor. Dar ekranda önizlemenin kayıt düğmesinden önce gelmesi de taslaktaki gibi. Farklar: kategoriler ayrı sayfada, panelde kategori dağılımı ve hızlı işlemler yok, dar ekran kartları daha uzun, ikincil metin daha koyu. Bunlar önceki fazların veya kontrast düzeltmesinin sonucudur; tasarım yeniden çizilmedi.
- **Sürüm bilgisi:** Rozetin yerine başka bir etiket konmadı; bütün özellikler açık.
- **Ürün seçimi:** 5.000 ürünlük listede aranabilir seçim yeni bir özellik olur; bu fazda yapılmadı.

## Kalan sınırlar

- Hareket sayfası 5.000 üründe hâlâ 2,2 MB'tır ve ürünü uzun bir listeden seçmek zordur.
- Ekran okuyucu, gerçek telefon, Edge dışındaki tarayıcılar, Windows yüksek karşıtlık modu ile fare üzerindeyken ve devre dışıyken kontrast denenmedi.
- Bildirim cümlesi içindeki “Listede göster” bağlantısı 44 px'ten kısadır.
- 768 px'te geçmiş tablosundaki uzun e-posta satıra bölünür.
- Süreler bu bilgisayarın yerel ölçümüdür; uzak veritabanı E'de ölçülmelidir.
- Build, `src/lib/local/config.ts` için dosya izleme uyarısı vermeyi sürdürüyor; E'de ele alınmalı.
- Kalıcı yönetici hesabı henüz yok; kullanıcı kuracak.

## Sonraki fazlar için not

`local-test.ps1` artık dokuz paketi sırayla çalıştırır. T21 paketindeki klavye akışı, Faz 15'in uçtan uca denemesinin büyük bölümünü kapsar; yeniden başlatma ve kalıcılık orada ayrıca sınanmalıdır. Panel testi Türkiye saatiyle 23:30–00:05 arasında başlamaz.

## Git kaydı

Başlangıç: `9ba1552`, main, temiz çalışma ağacı. İçerik commit'i: **`d3be831bfee3345747a25ebef77d4ec70db13730`**, 53 dosya. `git push origin main` başarılı; uzak kimlik eşleşti. Bu bilgi ayrı kapanış commit'inde tutulur.

## Anlama sorusu ve sonraki iş

**Görsel kalite ile kullanılabilirliği nasıl birlikte değerlendiririz?** Öğrenci cevabı bekleniyor.

Sonraki iş yalnız ayrı bir çalışmada [D Faz 15 komutudur](../../prompts/faz-15-baslat.txt).
