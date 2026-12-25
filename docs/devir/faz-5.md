# D Faz 5 devir kaydı

- Ana aşama: **D — DEVAM_EDIYOR**.
- D faz numarası: **5 — TAMAMLANDI, gerçek yerel kapsam**.
- Tarih: 25 Aralık 2026, Europe/Istanbul.
- Danışman değerlendirmesi: **INCELENMEDI**; öğrenci cevabı bekleniyor.
- Araç/model: Claude Code (Claude Opus 5.6), PowerShell, Git Bash, Node/npm, PostgreSQL 17.12, Playwright/Edge, Vitest, Biome, TypeScript, Git. Kullanıcı 25 Aralık'ta geliştirmeyi Codex'ten Claude'a aldı. Alt ajan kullanılmadı.

## Yapılanlar

| Dosya/grup | Sonuç |
|---|---|
| `src/app/(protected)/urunler/kategoriler`, `src/components/categories` | Kategori listeleme, ekleme, ad düzenleme ve onaylı silme. Ürünler sayfasından açılır; ayrı ana menü eklenmedi (Faz 1 tasarım kararı). |
| `src/lib/categories` | Ad normalleştirme (saf modül ve birim testi) ve veri işlemleri. |
| `supabase/migrations/20261225000000_category_management.sql` | Yalnız etkin yöneticiye kategori yazma izni; RLS politikaları; normalleştirilmiş ad kısıtı. Önceki migration'lar değişmedi. |
| `(protected)/loading.tsx`, `error.tsx`, `urunler/loading.tsx` | Yükleniyor ve hata ekranlarında menü görünür kalır. Mevcut ortak bileşenler kullanılır. |
| `scripts/local-test.ps1`, `check-categories.mjs`; `local-db.ps1`, `local-auth.*`, `check-auth.mjs`, `src/lib/local/config.ts` | Ayrı test ortamı ve T24 kabul betiği. |

Yeni npm paketi eklenmedi.

## Kararlar

- **Ad kuralı:** Baştaki/sondaki boşluk silinir, içteki boşluklar teke iner, harfler NFC biçimine getirilir. Boş, 100 karakterden uzun veya görünmez karakter içeren ad reddedilir. DB boşluk, NFC ve uzunluğu ayrıca denetler; görünmez karakter denetimi yalnız sunucudadır.
- **Tekrar ad:** DB'deki `lower(name)` indeksi karar verir. Türkçe kuralla "Işık" ve "IŞIK" aynı addır; "I" ile "i" farklı harftir. Bu yüzden "DIGITAL" ile "digital" ayrı sayılır.
- **Silme:** Ürünü olan kategori silinmez; arşivli ürün de sayılır. Buton kapalı gelir, asıl korumayı DB'deki `ON DELETE RESTRICT` ilişkisi sağlar.
- **İzin:** `stockmind_app` kategoride yalnız `name` alanını yazabilir. Ürün, stok ve izin tablolarına yazma kapalıdır.
- **Sayfalama yok:** Kategori sayısının küçük kalacağı varsayıldı.

## Ayrı test ortamı

Önceki kabul betiği boş geliştirme DB'si istiyordu; kalıcı yönetici hesabı kurulunca çalışamazdı. Testler artık ayrı bir PostgreSQL kümesinde (54330) ve 3100 portundaki uygulamada çalışır; kendi parolaları vardır. Betikler Test ortamı dışında başlamayı reddeder.

## Gerçek doğrulama

| Kontrol | Sonuç |
|---|---|
| T24 | **18 kontrol** geçti: [kanıt](../dogrulama/faz-5/kategori-sonuclar.json). Ekleme/düzenleme/silme, boş/uzun/tekrar ad, bağlı ürün, aynı anda iki ekleme, yükleniyor/hata durumu, klavyeyle ekleme, dört genişlik. |
| Yetkisiz istek | Tarayıcının gerçek ekleme isteği oturumsuz, izinsiz, izni kaldırılmış ve yabancı kaynaklı olarak tekrar gönderildi; kayıt oluşmadı. Aynı istek izinli yöneticiyle çalıştı. |
| DB rolü | İzinsiz ekleme 42501; izinsiz güncelleme/silme sıfır satır; bağlı ürünlü silme 23503; bozuk ad 23514. |
| T01–T02 tekrarı | **25 kontrol** geçti: [kanıt](../dogrulama/faz-5/giris-tekrar-sonuclar.json). |
| Birim testi | Ad normalleştirme için 11 test geçti. |
| Kalite | lint, typecheck, build ve `check:versions` ayrı ayrı geçti. |
| Geliştirme DB'si | Yeni migration uygulandı. |

Görüntüler: [boş](../dogrulama/faz-5/bos-1280.png), [masaüstü](../dogrulama/faz-5/kategoriler-1440.png), [dar ekran](../dogrulama/faz-5/kategoriler-320.png).

## Giderilen sorunlar

- Ürünler'den Kategoriler'e geçişte yükleniyor ekranı görünmüyordu; test yakaladı, `urunler/loading.tsx` eklendi.
- PostgreSQL onu başlatan terminale bağlıydı; terminal kapanınca çöktü (0xC0000142). `local-db.ps1` sunucuyu artık kendi gizli penceresinde başlatıyor. Başlatan terminal kapandıktan sonra çalıştığı doğrulandı.

## Kalan sınırlar

- Kalıcı yönetici hesabı henüz yok; kullanıcı kuracak.
- `npm test`, proje küçük harfli `c:\` yoluyla açılırsa Vitest hatası verir; `C:\` ile çalışır.
- Supabase/uzak DB, ekran okuyucu ve Edge dışındaki tarayıcılar denenmedi. Kategori adındaki Türkçe harf kuralı E'de uzak DB'de yeniden sınanmalı.

## Git kaydı

Başlangıç: `c16f5d6`, main, temiz çalışma ağacı. İçerik commit'i: **`3676de012a8a7ea9dd8ff790d474bc86ed5ac3d2`**, 40 dosya. `git push origin main` başarılı; uzak kimlik eşleşti. Bu bilgi ayrı kapanış commit'inde tutulur.

## Anlama sorusu ve sonraki iş

**Bir kategori silindiğinde bağlı ürünlere ne olmalıdır ve StockMind bunu neden yalnız butonu kapatarak çözmez?** Öğrenci cevabı bekleniyor.

Sonraki iş yalnız yeni sohbette [D Faz 6 komutudur](../../prompts/faz-6-baslat.txt).
