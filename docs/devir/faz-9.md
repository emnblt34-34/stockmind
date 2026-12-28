# D Faz 9 devir kaydı

- Ana aşama: **D — DEVAM_EDIYOR**.
- D faz numarası: **9 — TAMAMLANDI, gerçek yerel kapsam**.
- Tarih: 28 Aralık 2026, Europe/Istanbul.
- Danışman değerlendirmesi: **INCELENMEDI**; öğrenci cevabı bekleniyor.
- Araç/model: Claude Code (Claude Opus 5.6), PowerShell, Git Bash, Node/npm, PostgreSQL 17.12, Playwright/Edge, Vitest, Biome, TypeScript, Git. Alt ajan kullanılmadı.

## Yapılanlar

| Dosya/grup | Sonuç |
|---|---|
| `supabase/migrations/20261228030000_stock_corrections.sql` | `record_stock_movement` düzeltme girişi ve çıkışını da kaydeder. Türün yönü `stock_movement_sign`, işlemi yapanın e-postası `list_movement_actors` işlevindedir. Önceki migration'lar değişmedi. |
| `src/lib/movements/input.ts` ve birim testi | Düzeltme türleri ve zorunlu gerekçe. |
| `src/lib/movements/data.ts` | En yeni 25 hareketi önceki/yeni stokla okuyan sorgu. |
| `movement-history.tsx`, `movement-badge.tsx` | Geçmiş tablosu ve ortak tür etiketi. |
| `movement-form.tsx`, `hareketler/actions.ts`, `hareketler/page.tsx` | Gerekçe alanı, "farkı yazın" yardımı, türe göre ret metni. |
| `globals.css`, `badge.tsx`, panel ve üst bilgi | Uyarı renginde etiket, tablo hizası, güncel metinler. |
| `scripts/lib/local-admin.mjs` | Yeni yerel hesabın e-postası `auth.users` satırına da yazılır. |
| `scripts/check-movements.mjs` | Düzeltme ve geçmiş kontrolleri; eski kontroller korundu. |

Yeni npm paketi eklenmedi.

## Kararlar

- **Düzeltme yeni bir harekettir:** Eski kayıt değişmez. Kullanıcı sayılan adedi değil, farkı yazar: kayıtta 13, sayımda 11 ise 2 düzeltme çıkışı.
- **Tek yol:** Düzeltme aynı işlevden geçer. Yetki, kilit, tekrar, arşiv ve yetersiz stok kuralları bu yüzden kendiliğinden geçerlidir.
- **Gerekçe iki yerde zorunlu:** Sunucu Türkçe hata verir; veritabanı kısıtı doğrudan isteği de reddeder.
- **Geçmişte düzenleme yok:** Uygulama rolünün yazma izni yoktur. Tetikleyici, veritabanı sahibinin değiştirme ve silme isteğini de reddeder.
- **Önceki/yeni stok saklanmaz:** Güncel stoktan sonraki hareketler çıkarılarak hesaplanır. Böylece bakiyenin ikinci bir kopyası oluşmaz.
- **İşlemi yapan:** Kimlik tabloları kapalı kalır. Yalnız izin listesindeki hesapların e-postası, yalnız etkin yöneticiye gösterilir.
- **Tüketim ayrımı:** Düzeltmenin türü ayrıdır. Analiz yalnız `out` türünü sayacaktır; hesabın kendisi Faz 12'dedir.
- **Tasarım farkı:** Stitch masaüstü ekranındaki SKU ile önceki ve sonraki stok sütunları ürün ve miktar hücrelerine alındı. Ayrı sütunlar 768 ve 1024 px'te sözcükleri bölüyordu.

## Gerçek doğrulama

Hepsi üretim derlemesi, gerçek PostgreSQL ve ayrı test ortamında çalıştı.

| Kontrol | Sonuç |
|---|---|
| Hareket kabulü | **55 kontrol** geçti: [kanıt](../dogrulama/faz-9/hareket-sonuclar.json). |
| Stok 13, 2 düzeltme çıkışı | Stok 11; yeni kayıt eklendi, önceki iki kayıt aynı kaldı. |
| T25, gerekçe | Boş ve yalnız boşluk gerekçe formda, doğrudan istekte ve veritabanında reddedildi. |
| T25, geçmiş | Değiştirme, silme ve boşaltma, uygulama rolünde 42501, veritabanı sahibinde 23514 ile reddedildi; kayıtlar aynı kaldı. |
| Negatif stok | Stok 5 iken 8 düzeltme çıkışı reddedildi. Aynı anda gelen 4 çıkış ve 4 düzeltme çıkışından yalnız biri kaydedildi; stok 1. |
| T08–T09 (düzeltme) | Tekrar istek ve beş eş zamanlı eş istek bir kez sayıldı. Farklı içerikle aynı kimlik reddedildi. |
| T04, T10 (düzeltme) | Geçersiz miktar, sınır aşımı ve arşivli ürün reddedildi. |
| T11 (düzeltme) | Doğrudan kayıt ekleme reddedildi. Oturumsuz, izinsiz ve yabancı kaynaklı istekler stoğu değiştirmedi; geçmiş ve e-posta okunamadı. |
| Geçmiş listesi | Alanlar, sıra, Türkiye saati, 25 kayıt sınırı, arşivli ürün ve HTML içeren gerekçenin düz metin gösterimi doğrulandı. |
| Hız | 20.000 sentetik hareketle sayfa yanıtı 32–57 ms (altı yerel istek). |
| Görünüm ve klavye | 1440, 1024, 768, 390 ve 320 px'te 1000 karakterlik gerekçeyle taşma yok. Düzeltme yalnız klavyeyle kaydedildi. |
| Önceki fazların tekrarı | T01–T02 [25](../dogrulama/faz-9/giris-tekrar-sonuclar.json), T24 [18](../dogrulama/faz-9/kategori-tekrar-sonuclar.json), ürün [24](../dogrulama/faz-9/urun-tekrar-sonuclar.json) kontrol geçti. |
| Birim testi | 65 test geçti. |
| Kalite | lint, typecheck, build ve `check:versions` ayrı ayrı geçti. |
| Geliştirme DB'si | Yeni migration uygulandı; tablolar öncesinde boştu. |

**Bir kez görülen zaman aşımı:** Ürün paketinde `/urunler/yeni` sayfası bir koşuda 8 saniyede yüklenmedi. Sunucu ve veritabanı günlüklerinde ilgili hata yoktu. Paket sonra tek başına üç kez, dört paketlik aynı sırada da bir kez geçti. Neden bulunamadı; yinelenirse incelenmeli.

Önceki fazların tekrarından sonra yalnız geçmiş tablosunun sütunları birleştirildi. Son derlemede hareket paketi, birim testi ve kalite kontrolleri yeniden çalıştı; giriş, kategori ve ürün paketleri çalıştırılmadı.

Görüntüler: [geçmiş](../dogrulama/faz-9/gecmis-1440.png), [1024 px](../dogrulama/faz-9/gecmis-1024.png), [768 px](../dogrulama/faz-9/gecmis-768.png), [320 px](../dogrulama/faz-9/gecmis-320.png), [gerekçe hatası](../dogrulama/faz-9/gerekce-hata-320.png). E-postalar rastgele üretilmiş test hesaplarıdır.

## Kalan sınırlar

- Ekranda yalnız en yeni 25 hareket ve toplam sayı görünür. Daha eskileri saklanır; filtre ve sayfalama Faz 10'dadır.
- Düzeltme, hangi eski kaydı düzelttiğini ayrı bir alanda tutmaz; bu bilgi gerekçeye yazılır.
- Sıra ve önceki/yeni stok kayıt saatine dayanır. Sunucu saati geri alınırsa listedeki ara stoklar yanıltıcı olabilir; güncel bakiye etkilenmez.
- Build, `src/lib/local/config.ts` için dosya izleme uyarısı vermeyi sürdürüyor; E'de ele alınmalı.
- Kalıcı yönetici hesabı henüz yok; kullanıcı kuracak.
- Supabase/uzak DB, ekran okuyucu ve Edge dışındaki tarayıcılar denenmedi.

## Faz 10 için not

`listRecentMovements`, `src/lib/movements/data.ts` içindedir ve `occurred_at desc, id desc` ile sıralar; aynı sıra için indeksler hazırdır. Önceki/yeni stok, ürünün daha yeni hareketleri toplanarak bulunur. İlk 25 kayıtta bu iş küçüktür; eski sayfalarda büyür ve ölçülmelidir. Filtre bu toplamı daraltmamalıdır, yoksa stok yanlış çıkar. `check-movements.mjs` içindeki `history()` tabloyu sütun sırasıyla okur.

## Git kaydı

Başlangıç: `73aa334`, main, temiz çalışma ağacı. İçerik commit'i: **`338beb0cd0ec6ddc9f2cbc82d4b37f3b4505f0b8`**, 32 dosya. `git push origin main` başarılı; uzak kimlik eşleşti. Bu bilgi ayrı kapanış commit'inde tutulur.

## Anlama sorusu ve sonraki iş

**Yanlış stok bilgisini geçmişi silmeden nasıl düzeltebiliriz?** Öğrenci cevabı bekleniyor.

Sonraki iş yalnız yeni sohbette [D Faz 10 komutudur](../../prompts/faz-10-baslat.txt).
