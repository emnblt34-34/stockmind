# D Faz 12 devir kaydı

- Ana aşama: **D — DEVAM_EDIYOR**.
- D faz numarası: **12 — TAMAMLANDI, gerçek yerel kapsam**.
- Tarih: 28 Aralık 2026, Europe/Istanbul.
- Danışman değerlendirmesi: **INCELENMEDI**; öğrenci cevabı bekleniyor.
- Araç/model: Claude Code (Claude Opus 5.6); kullanıcının isteğiyle ana sohbetten başlatılan ayrı yardımcı ajan. PowerShell, Git Bash, Python, Node/npm, PostgreSQL 17.12, Playwright/Edge, Vitest, Biome, TypeScript, Git.

## Yapılanlar

| Dosya/grup | Sonuç |
|---|---|
| `src/lib/analysis/suggestion.ts` ve testi | Bütün hesap kuralları: izlenen gün, ortalama, yeterlilik, sipariş, sonuç türü ve sıralama. Veritabanı ve ekran bilmez. |
| `src/lib/analysis/view.ts`, `filter.ts` ve testleri | Gerekçe cümleleri, sayı biçimleri ve filtre okuma. |
| `src/lib/analysis/data.ts` | Etkin ürünleri ve dönem çıkış toplamlarını tek sorguda okuyan `readAnalysis`. |
| `src/app/(protected)/analiz/page.tsx`, `src/components/analysis/` | Dönem, sonuç sayıları, filtre, sayfalı liste, her üründe gerekçe ve açılır “Nasıl hesaplanır?”. |
| `product-search-fields.tsx`, `products/data.ts`, `lists/params.ts` | Ad/SKU ve kategori filtresi ürün listesiyle ortak hale geldi (`MATCHES_SEARCH`); bellekteki liste için `pageOf`. |
| `app-shell.tsx`, `badge.tsx`, `globals.css` | “Analiz henüz açık değil” bildirimi kaldırıldı; “Stok bitti” etiketi eklendi. |
| `scripts/check-analysis.mjs`, `local-test.ps1`, `local-auth.ps1` | Kabul paketi: `TestAnalysis`. |

Yeni npm paketi veya migration yok; bu nedenle Dev veritabanına bir şey uygulanmadı.

## Kararlar

- **30 gün sınırı:** Yalnız 00:00'dan gün sonuna kadar izlenen günler sayılır. İzleme gün içinde başladıysa o yarım gün sayılmaz. İzleme, dönemin ilk günü tam 00:00'da başladıysa hesap yapılır; bir mikro saniye sonra başladıysa yapılmaz. 1 Aralık'ta gün içinde eklenen ürünün ilk hesabı 1 Ocak'ta görünür; ekran bu tarihi yazar.
- **İzleme başlangıcı** `products.tracking_started_at` alanından okunur; harekete bakılmaz.
- **Yuvarlama:** Miktar × gün önce çarpılır, 30'a en son bölünür. Ortalama önce yuvarlansaydı 62 çıkış ve 15 gün için 31 yerine 32 adet çıkardı. Sipariş yukarı, yeterlilik tam güne aşağı yuvarlanır.
- **Yanlış kesinlik:** Hesaplanamayan değer `—` olur. Bir yılı aşan yeterlilik “1 yıldan uzun”, bir günün altı “1 günden az” yazar. Yuvarlanan sayı gerekçede `≈` ile gösterilir.
- **Tedarik ve güvenlik günü 0 ise** formül 0 verir. Ekran bunu “Yeterli stok” saymaz, nedenini yazar ve ürün formuna götürür.
- **Sıra:** Stoğu biten, kritik, sipariş önerilen, diğerleri; her grupta önce yeterliliği en kısa olan.
- **Filtre:** Hesap kuralı tek yerde kalsın diye sonuç filtresi ve sıralama sunucuda, eşleşen ürünler okunduktan sonra uygulanır. Tarayıcıya yalnız 25 ürünlük sayfa gider.
- **Arşivli ürün** analize girmez. **Minimum stok** önerilen miktara eklenmez; ikisi de ekranda yazılı.
- **Taslaktan farklar:** CSV düğmesi Faz 13'e bırakıldı. Gerekçe gizli değil, her ürünün altında açık durur. “En fazla normal çıkış” kartı panelde zaten olduğu için tekrarlanmadı.

## Gerçek doğrulama

Hepsi üretim derlemesi, gerçek PostgreSQL ve ayrı test ortamında çalıştı.

| Kontrol | Sonuç |
|---|---|
| Analiz kabulü | **20 kontrol** geçti: [kanıt](../dogrulama/faz-12/analiz-sonuclar.json). |
| T16 | 90 çıkış, stok 15, 7+3 gün: 3,0 adet/gün, 5 gün, 15 adet. |
| T26 | Aynı çıkış, stok 40: öneri 0 adet. |
| T17 | 29 tam gün izlenen ve bugün eklenen üründe “Yeterli veri yok”; kritik uyarı yine görünür. |
| T18 | Tam geçmiş, sıfır çıkış: “Bu dönemde çıkış yok”; stok 0 iken de sipariş uydurulmaz. |
| T19 | Açılış, giriş ve iki yönlü düzeltme ortalamayı değiştirmedi. |
| T27 | Bugünkü çıkış sayılmadı. Dönemin ilk anı ve son mikro saniyesi sayıldı; bir önceki mikro saniye sayılmadı. İzleme sınırının iki yanı denendi. |
| T15 (analiz) | Stok minimumun bir üstü, eşiti ve bir altındayken analiz, panel ve ürün listesi aynı kritik sayıyı verdi. |
| Elle hesap | 10 ürünün bütün sütunları, sırası ve sonuç sayıları elle yazılanla eşleşti. |
| Ayrı hesap | 190 ürünün 8 sayfadaki sonucu, tablo dökümünden tam sayılarla yapılan ayrı hesapla eşleşti. |
| Güncelleme | Formdan kaydedilen çıkış stoğu hemen, ortalamayı değiştirmeden düşürdü. Yeni tedarik günleri tarayıcının geri düğmesiyle dönünce de göründü. |
| Otomatik işlem yok | Sayfa açılınca ürün ve hareket kayıtları değişmedi; sayfada yalnız “Filtrele” düğmesi var. |
| Erişim | Oturumsuz, izinsiz ve izni kaldırılmış istekler veri görmedi. Uygulama rolü izleme başlangıcını değiştiremedi. |
| Görünüm, klavye, durumlar | 1440, 1024, 768, 390 ve 320 px'te en uzun ad ve en büyük sayılarla taşma yok; yükleniyor, boş, sonuç yok ve hata ekranları açıldı. |
| Hız | 5.000 ürün ve 20.000 hareketle liste 56–67 ms, sonuç filtresi 56–77 ms, arama 40 ms (altışar yerel istek). |
| Önceki fazların tekrarı | Panel [18](../dogrulama/faz-12/panel-tekrar-sonuclar.json), liste [19](../dogrulama/faz-12/liste-tekrar-sonuclar.json), hareket [55](../dogrulama/faz-12/hareket-tekrar-sonuclar.json), ürün [24](../dogrulama/faz-12/urun-tekrar-sonuclar.json), T24 [18](../dogrulama/faz-12/kategori-tekrar-sonuclar.json), T01–T02 [25](../dogrulama/faz-12/giris-tekrar-sonuclar.json) kontrol geçti. |
| Birim testi | 148 test geçti (21 yeni). |
| Kalite | lint, typecheck, build ve `check:versions` ayrı ayrı geçti. |

Kontrol sırasında 1024 ve 768 px'te ürün adının harf harf bölündüğü ve büyük sayıların taştığı görüldü; sütun genişlikleri sabitlenerek düzeltildi.

Görüntüler: [1440 px](../dogrulama/faz-12/analiz-1440.png), [768 px](../dogrulama/faz-12/analiz-768.png), [390 px](../dogrulama/faz-12/analiz-390.png), [hesap açıklaması](../dogrulama/faz-12/yontem-1440.png), [yeterli veri yok, 320 px](../dogrulama/faz-12/veri-yok-320.png). Veriler sentetiktir.

## Kalan sınırlar

- Her istekte filtreye uyan bütün etkin ürünler sunucuda okunur. 5.000 ürüne kadar ölçüldü; çok daha büyük listeler denenmedi.
- Gerçek kullanımda yeni eklenen ürün için ilk öneri yaklaşık bir ay sonra çıkar.
- Dar ekranda her ürün kartı uzundur; liste 25 üründe uzun kaydırma ister.
- Gece yarısı açık kalan sayfa kendiliğinden yenilenmez.
- Build, `src/lib/local/config.ts` için dosya izleme uyarısı vermeyi sürdürüyor; E'de ele alınmalı.
- Kalıcı yönetici hesabı henüz yok; kullanıcı kuracak.
- Supabase/uzak DB, ekran okuyucu ve Edge dışındaki tarayıcılar denenmedi.

## Sonraki fazlar için not

CSV (Faz 13) analiz için aynı `readAnalysis`, `parseAnalysisFilter`, `hasOutcome` ve `byUrgency` işlevlerini kullanabilir; sonuç zaten sayfalanmadan önceki tam listedir. Hesaplanmayan değer CSV'de 0 yazılmamalıdır. `app-shell.tsx` içindeki “CSV raporu henüz açık değil” bildirimi Faz 13'te güncellenmelidir.

## Git kaydı

Başlangıç: `94eb806`, main, temiz çalışma ağacı. İçerik commit'i: **`c3be75ddf1ad186a04151f404b3021caf855c72e`**, 41 dosya. `git push origin main` başarılı; uzak kimlik eşleşti. Bu bilgi ayrı kapanış commit'inde tutulur.

## Anlama sorusu ve sonraki iş

**Hareketli ortalamaya dayanan öneri ile eğitilmiş makine öğrenmesi modeli arasındaki fark nedir?** Öğrenci cevabı bekleniyor.

Sonraki iş yalnız ayrı bir çalışmada [D Faz 13 komutudur](../../prompts/faz-13-baslat.txt).
