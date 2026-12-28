# D Faz 13 devir kaydı

- Ana aşama: **D — DEVAM_EDIYOR**.
- D faz numarası: **13 — TAMAMLANDI, gerçek yerel kapsam**.
- Tarih: 28 Aralık 2026, Europe/Istanbul.
- Danışman değerlendirmesi: **INCELENMEDI**; öğrenci cevabı bekleniyor.
- Araç/model: Claude Code (Claude Opus 5.6); kullanıcının isteğiyle ana sohbetten başlatılan ayrı yardımcı ajan. PowerShell, Git Bash, Python, Node/npm, PostgreSQL 17.12, Playwright/Edge, Vitest, Biome, TypeScript, Microsoft Excel 16, Git.

## Yapılanlar

| Dosya/grup | Sonuç |
|---|---|
| `src/app/api/rapor/[rapor]/route.ts` | Tek indirme adresi: `/api/rapor/urunler`, `/hareketler`, `/analiz`. Oturum ve izin denetimi, Türkçe ret metinleri. |
| `src/lib/reports/` ve testleri | CSV kodlaması ve formül güvenliği (`csv.ts`), sütunlar (`columns.ts`), sayfalarla aynı filtre ve sorguları çağıran raporlar (`data.ts`). |
| `src/components/reports/` | “CSV indir” bağlantısı; hazırlanıyor, hazır ve hata durumları. |
| `product-list.tsx`, `movement-history.tsx`, `analysis-list.tsx` | Bağlantı, uygulanmış filtrenin sonuç özetinde durur. |
| `products/data.ts`, `movements/data.ts` | `listProducts` ve `listMovements` istenen satır sayısını alabilir; sorgular değişmedi. |
| `products/status.ts`, `analysis/view.ts`, `analysis/suggestion.ts`, iki tablo, `badge.tsx` | Stok durumu etiketi ve analiz seçimi, ekran ile raporun ortak işlevi oldu. |
| `app-shell.tsx`, `list-states.tsx`, `icon.tsx`, `globals.css` | “CSV raporu henüz açık değil” bildirimi kaldırıldı; boş sonuç metni ve indirme simgesi. |
| `scripts/check-reports.mjs`, `local-test.ps1`, `local-auth.ps1` | T13 kabul paketi: `TestReports`. |

Yeni npm paketi veya migration yok; bu nedenle Dev veritabanına bir şey uygulanmadı.

## Kararlar

- **Üç rapor:** Ürün/stok, hareket ve analiz. Analiz raporu tasarımda ve makalede geçtiği, hazır sorguyu kullandığı için eklendi.
- **Kapsam:** Rapor filtrenin bütün sayfalarını içerir. Liste açıldıktan sonra kaydedilen hareketler de rapora girer; dosya indirme anını gösterir.
- **Satır sınırı 50.000:** Sonuç daha uzunsa kesilmiş dosya verilmez. Ekran sınırı söyler, sunucu da isteği reddeder.
- **Geçersiz filtre ve boş sonuç:** Dosya oluşmaz, nedeni yazılır.
- **Biçim:** UTF-8 BOM, noktalı virgül, CRLF; ondalık ayraç virgül. Türkçe Windows'ta liste ayracı noktalı virgüldür. BOM, Excel'in Türkçe harfleri UTF-8 okumasını sağlar.
- **Formül güvenliği:** Tırnaklama formülü durdurmaz. `=`, `+`, `-`, `@` (tam genişlikli biçimleri dahil) ile başlayan metnin önüne kesme işareti (`'`) konur; önde boşluk veya görünmeyen karakter olsa da. Sekme, CR ve LF ile başlayan metin de böyledir. Kesme işareti hücrede görünür: “-5 derece” adı `'-5 derece` olur.
- **Sayılar sayı kalır:** Kural yalnız metne uygulanır. Çıkış hareketi `-7` olarak yazılır ve toplanabilir.
- **Tarih:** Türkiye saatiyle `2026-12-28 14:05:33`. Excel bunu tarih olarak okudu.
- **Analiz:** Hesaplanmayan değer boş hücredir, 0 değildir; nedeni “Analiz sonucu” ve “Gerekçe” sütunlarındadır. Ekran “1 yıldan uzun” yazarken raporda gün sayısı durur; sütun adı aşağı yuvarlandığını söyler.
- **Bağlantının yeri:** Taslakta filtre düğmelerinin yanındadır. Burada uygulanmış filtrenin özetindedir; yazılıp uygulanmamış filtre rapora girecekmiş gibi görünmez.
- **İndirme:** Dosya önce tümüyle alınır, sonra kaydedilir. Hata sayfada kalır ve dosya olarak inmez.

## Gerçek doğrulama

Kabul paketleri üretim derlemesi, gerçek PostgreSQL ve ayrı test ortamında çalıştı. Dosyalar pakete yazılan ayrı, katı bir ayrıştırıcıyla geri okundu. Beklenen satırlar tablo dökümünden ayrıca hesaplandı.

| Kontrol | Sonuç |
|---|---|
| T13 kabulü | **20 kontrol** geçti: [kanıt](../dogrulama/faz-13/rapor-sonuclar.json). |
| Filtre ve sayfalar | Ürünlerde 6, hareketlerde 8 filtre; satırlar ve sıra, listenin bütün sayfaları gezilerek de eşleşti (70 ürün 3 sayfa). |
| Analiz | Bütün ürünler ve beş sonuç filtresi ayrı hesapla eşleşti; hesaplanmayan hücreler boş. |
| Karakterler | Türkçe harf, emoji, virgül, noktalı virgül, çift tırnak, LF ve CRLF hücre içinde korundu. |
| Formül | 15 tehlikeli ürün, kategori ve açıklama metni etkisizleşti; negatif miktar sayı kaldı. |
| Gerçek Excel | Örnek üç rapor Excel 16'da açıldı: 0 formül, bütün hücreler Python'un CSV okuyucusuyla aynı. Korumasız denemede `=1+1` formül olarak çalıştı: [kanıt](../dogrulama/faz-13/excel-sonuclar.json). |
| Erişim | Oturumsuz ve sahte oturum 401; izinsiz ve izni kaldırılmış hesap 403. İzin, rapor hazırlanırken kaldırılınca da 403. Hiçbir ret veri içermedi; yanıtlar `private, no-store`. |
| Hata durumları | DB hatası, bağlantı kesilmesi, yabancı yanıt, yetki ve oturum kaybı sayfada anlatıldı; dosya inmedi. |
| Bekleme ve klavye | Üç hızlı tıklama tek istek gönderdi. Bağlantı klavyeyle kullanıldı. |
| Sınır ve hız | 50.000 hareket (9,6 MB) 0,70–0,74 sn; 5.000 ürün 46–54 ms; 5.000 ürünlük analiz 92–126 ms (dörder yerel istek). Bu dosyaların her satırı ayrı hesapla eşleşti. 50.001 satır reddedildi. |
| Görünüm | 1440, 1024, 768, 390 ve 320 px'te taşma yok; bağlantı en az 44 px. |
| Önceki fazların tekrarı | Analiz [20](../dogrulama/faz-13/analiz-tekrar-sonuclar.json), panel [18](../dogrulama/faz-13/panel-tekrar-sonuclar.json), liste [19](../dogrulama/faz-13/liste-tekrar-sonuclar.json), hareket [55](../dogrulama/faz-13/hareket-tekrar-sonuclar.json), ürün [24](../dogrulama/faz-13/urun-tekrar-sonuclar.json), T24 [18](../dogrulama/faz-13/kategori-tekrar-sonuclar.json), T01–T02 [25](../dogrulama/faz-13/giris-tekrar-sonuclar.json) kontrol geçti. |
| Birim testi | 178 test geçti (30 yeni). |
| Kalite | lint, typecheck, build ve `check:versions` ayrı ayrı geçti. |

Excel denemesi otomasyonla, tek seferde yapıldı; kabul paketinde tekrarlanmaz.

Görüntüler: [ürünler](../dogrulama/faz-13/urunler-1440.png), [hareketler, 768 px](../dogrulama/faz-13/hareketler-768.png), [analiz, 320 px](../dogrulama/faz-13/analiz-320.png), [oturum kapalı, 320 px](../dogrulama/faz-13/oturum-kapali-320.png). Veriler sentetiktir.

## Kalan sınırlar

- **Excel bazı ürün kodlarını değiştirir:** Çift tıklayınca `00123` → `123`, `1E5` → `1,00E+05`, `1-2` → `1.Şub` görünür. Dosyadaki değer doğrudur. Bu tür kodlarda Excel'in Veri > Metinden/CSV'den yolu ile sütun “Metin” seçilmelidir; bu yol denenmedi.
- Liste ayracı virgül olan bölgelerde Excel sütunları doğru ayırmaz. Hücre içindeki virgülden sonrası yeni hücre sayılabileceği için formül koruması da orada garanti değildir. Aynı içe aktarma yolu ve noktalı virgül seçimi gerekir.
- Excel'de tarih sütunu dar açılır ve `####` görünür; sütun genişletilince düzelir.
- Uygulanan filtre dosyanın içinde yazmaz.
- Dosya ortasında kopan bağlantı, LibreOffice/Google E-Tablolar, ekran okuyucu ve Edge dışındaki tarayıcılar denenmedi.
- Rapor bellekte hazırlanır. Uzak veritabanında 50.000 satırın süresi E'de ölçülmelidir; sorgu sınırı 5 saniyedir.
- Build, `src/lib/local/config.ts` için dosya izleme uyarısı vermeyi sürdürüyor; E'de ele alınmalı.
- Kalıcı yönetici hesabı henüz yok; kullanıcı kuracak.

## Sonraki fazlar için not

Faz 14, indirme bağlantısını diğer ekranlarla birlikte klavye ve dar ekranda değerlendirebilir. Hareket raporu, filtreyi doğrulamak için bütün ürünleri okur; hareket ekranındaki bilinen yük burada da vardır. Yeni sütun yalnız `reports/columns.ts` içine eklenir. T20 (Faz 15) için “CSV indir” bağlantısı hazırdır.

## Git kaydı

Başlangıç: `1bf0334`, main, temiz çalışma ağacı. İçerik commit'i: **`c0686f83ec3d2dde2d4ceb3b4cb8731af51252eb`**, 47 dosya. `git push origin main` başarılı; uzak kimlik eşleşti. Bu bilgi ayrı kapanış commit'inde tutulur.

## Anlama sorusu ve sonraki iş

**CSV hücrelerinde yalnız tırnaklama yapmak neden her riski çözmez?** Öğrenci cevabı bekleniyor.

Sonraki iş yalnız ayrı bir çalışmada [D Faz 14 komutudur](../../prompts/faz-14-baslat.txt).
