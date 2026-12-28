# D Faz 11 devir kaydı

- Ana aşama: **D — DEVAM_EDIYOR**.
- D faz numarası: **11 — TAMAMLANDI, gerçek yerel kapsam**.
- Tarih: 28 Aralık 2026, Europe/Istanbul.
- Danışman değerlendirmesi: **INCELENMEDI**; öğrenci cevabı bekleniyor.
- Araç/model: Claude Code (Claude Opus 5.6); kullanıcının isteğiyle ana sohbetten başlatılan ayrı yardımcı ajan. PowerShell, Git Bash, Python, Node/npm, PostgreSQL 17.12, Playwright/Edge, Vitest, Biome, TypeScript, Git.

## Yapılanlar

| Dosya/grup | Sonuç |
|---|---|
| `src/lib/dashboard/data.ts` | Panelin bütün sayılarını tek sorguda okuyan `readDashboard`. |
| `src/lib/dashboard/view.ts` ve testi | Dönem seçimi, grafik ekseni ve grafiğin yazılı özeti. |
| `src/components/dashboard/` | Kartlar, dönem seçimi, günlük grafik ve tablo, en çok çıkış yapılan ürünler, son hareketler. |
| `src/app/(protected)/page.tsx`, `globals.css`, `app-shell.tsx` | Örnek `—` değerleri kaldırıldı; panel gerçek kayıtlarla çalışıyor. |
| `src/lib/products/data.ts` | Kritik stok koşulu `IS_CRITICAL` olarak tek yere alındı. |
| `scripts/check-dashboard.mjs`, `local-test.ps1`, `local-auth.ps1` | T14 ve T15 kabul paketi: `TestDashboard`. |

Yeni npm paketi veya migration yok.

## Kararlar

- **Tek sorgu:** Kartlar, grafik ve listeler aynı anda okunur. Araya giren bir kayıt ya hepsinde vardır ya hiçbirinde. Tarayıcıya hareket satırları değil toplamlar gider.
- **Dönem:** Son 7 veya son 30 gün; adreste `?donem=30`. **Bugün dahildir**, böylece yeni hareket grafikte hemen görünür. Ekran bugünün henüz tamamlanmadığını yazar. Stitch taslağı yalnız tamamlanan günleri gösteriyordu. Faz 12 analizi bugünü dışarıda bırakmayı sürdürür.
- **Grafiğe girenler:** Yalnız stok girişi ve stok çıkışı. Açılış ve düzeltmeler dahil değildir; ekranda yazılıdır.
- **Toplam stok:** Yalnız aktif ürünleri kapsar. Arşivli üründe stok kalmışsa kartta ayrıca belirtilir. Arşivli ürünün dönem içindeki hareketleri grafikte ve çıkış listesinde kalır.
- **Kritik stok:** Kart ile `/urunler?stok=kritik` listesi aynı koşulu kullanır; kart o listeye bağlanır.
- **Son hareketler:** Faz listesinde yoktu, proje makalesindeki G07 gereksinimi istediği için eklendi.
- **Stok değeri:** Birim maliyet alanı olmadığı için gösterilmedi. Çıkış listesinde “satış geliri değildir” yazar.
- **Erişilebilirlik:** Grafiğin yanında yazılı özet ve açılır günlük tablo vardır. Giriş her zaman soldaki çubuktur.
- **Kapsam dışı bırakılanlar:** Taslaktaki kategori dağılımı ve “bugünkü hareketler” kartı bu fazın işlerinde yoktu, eklenmedi.

## Gerçek doğrulama

Hepsi üretim derlemesi, gerçek PostgreSQL ve ayrı test ortamında çalıştı.

| Kontrol | Sonuç |
|---|---|
| T14 ve T15 kabulü | **18 kontrol** geçti: [kanıt](../dogrulama/faz-11/panel-sonuclar.json). |
| Elle hesap | 6 ürün ve 16 hareketlik örnekte kartlar, iki dönem, çubuk boyları ve sıralama elle yazılan sonuçla eşleşti. |
| Ayrı hesap | 300 karışık hareket ile 5.000 ürün/20.000 hareketin panel sonucu, tablo dökümünden ayrıca toplanan sonuçla eşleşti. |
| Boş dönem | Hiç kayıt yokken, yalnız açılış ve yalnız giriş varken hata yok. |
| Güncelleme | Formdan kaydedilen giriş ve çıkış, menüyle ve tarayıcının geri düğmesiyle dönünce panelde göründü. Reddedilen veya yinelenen istek sayıları değiştirmedi. |
| Eş zamanlı kayıt | Hareketler kaydedilirken panel 20 kez açıldı; toplam stok ile bugünkü giriş hep birbirini tuttu. |
| Kritik sınır | Stok minimumun bir üstü, eşiti ve bir altındayken kart ile ürün listesi aynı sayıyı verdi; arşivli ürün sayılmadı. |
| Gün sınırı | 00:00 ve 23:59:59.999999 kayıtları doğru güne düştü. |
| Erişim | Oturumsuz, izinsiz ve izni kaldırılmış istekler panel verisi görmedi. |
| Görünüm ve klavye | 1440, 1024, 768, 390 ve 320 px'te en uzun ad ve en büyük sayılarla taşma yok. Dönem ve tablo klavyeyle açıldı. |
| Yükleniyor/hata | Dönem değişirken eski sayılar kendi tarihleriyle kalır ve “Yükleniyor…” çıkar; okuma hatasında hata ekranı açıldı. |
| Hız | 5.000 ürün ve 20.000 hareketle 7 gün 23–35 ms, 30 gün 35–40 ms (altışar yerel istek). |
| Önceki fazların tekrarı | Liste [19](../dogrulama/faz-11/liste-tekrar-sonuclar.json), hareket [55](../dogrulama/faz-11/hareket-tekrar-sonuclar.json), ürün [24](../dogrulama/faz-11/urun-tekrar-sonuclar.json), T24 [18](../dogrulama/faz-11/kategori-tekrar-sonuclar.json), T01–T02 [25](../dogrulama/faz-11/giris-tekrar-sonuclar.json) kontrol geçti. |
| Birim testi | 127 test geçti. |
| Kalite | lint, typecheck, build ve `check:versions` ayrı ayrı geçti. Grafik renklerinin birbirinden ve zeminden ayrılması hesapla denetlendi. |

Testler iki taşma buldu ve ikisi de düzeltildi: 1024 px'te milyarlık stok toplamı, 320 px'te milyarlık günlük tablo değerleri.

Görüntüler: [7 gün](../dogrulama/faz-11/panel-1440.png), [30 gün](../dogrulama/faz-11/panel-30-1440.png), [768 px](../dogrulama/faz-11/panel-768.png), [320 px](../dogrulama/faz-11/panel-320.png), [günlük tablo](../dogrulama/faz-11/tablo-320.png), [gün ayrıntısı](../dogrulama/faz-11/ipucu-1440.png), [kayıt yokken](../dogrulama/faz-11/bos-1440.png). Veriler sentetiktir.

## Kalan sınırlar

- Panel kendiliğinden yenilenmez; ekranda verinin saati yazar.
- Fareyle açılan gün ayrıntısının klavye karşılığı günlük tablodur.
- Milyarlık değerlerde 320 px'te tablo hücresi iki satıra bölünür.
- Build, `src/lib/local/config.ts` için dosya izleme uyarısı vermeyi sürdürüyor; E'de ele alınmalı.
- Kalıcı yönetici hesabı henüz yok; kullanıcı kuracak.
- Supabase/uzak DB, ekran okuyucu ve Edge dışındaki tarayıcılar denenmedi. Yazdırma ve yüksek karşıtlık modu için stil var, denenmedi.

## Sonraki fazlar için not

Analiz (Faz 12) kritik stok için `IS_CRITICAL` koşulunu kullanmalıdır. `readDashboard` bugünü içerir; analiz son 30 **tamamlanmış** günü ayrıca hesaplamalıdır. Uygulama çerçevesindeki “analiz henüz açık değil” bildirimi Faz 12'de güncellenmelidir.

## Git kaydı

Başlangıç: `e358442`, main, temiz çalışma ağacı. İçerik commit'i: **`eac174c03daaabb20d7927da389c2071e4056dba`**, 36 dosya. `git push origin main` başarılı; uzak kimlik eşleşti. Bu bilgi ayrı kapanış commit'inde tutulur.

## Anlama sorusu ve sonraki iş

**Stok çıkış miktarı neden otomatik olarak satış geliri anlamına gelmez?** Öğrenci cevabı bekleniyor.

Sonraki iş yalnız ayrı bir çalışmada [D Faz 12 komutudur](../../prompts/faz-12-baslat.txt).
