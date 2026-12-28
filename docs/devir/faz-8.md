# D Faz 8 devir kaydı

- Ana aşama: **D — DEVAM_EDIYOR**.
- D faz numarası: **8 — TAMAMLANDI, gerçek yerel kapsam**.
- Tarih: 28 Aralık 2026, Europe/Istanbul.
- Danışman değerlendirmesi: **INCELENMEDI**; öğrenci cevabı bekleniyor.
- Araç/model: Claude Code (Claude Opus 5.6), PowerShell, Git Bash, Node/npm, PostgreSQL 17.12, Playwright/Edge, Vitest, Biome, TypeScript, Git. Alt ajan kullanılmadı.

## Yapılanlar

| Dosya/grup | Sonuç |
|---|---|
| `supabase/migrations/20261228020000_stock_issues.sql` | Aynı `record_stock_movement` işlevi `out` türünü ve yetersiz stok kontrolünü kazandı. Önceki migration'lar değişmedi. |
| `src/lib/movements/input.ts` ve birim testi | Çıkış türü, türün yönü (`+1` / `-1`) ve işaretli miktar metni. |
| `hareketler/actions.ts`, `hareketler/page.tsx` | Yetersiz stok metni; sonuçta işaretli miktar, önceki ve yeni stok. |
| `movement-form.tsx`, `badge.tsx`, `globals.css` | Önizlemede tür etiketi, yön ve yetersiz stok uyarısı. |
| Panel ve üst bilgi | Kullanıma açık işlevleri anlatan metinler. |
| `scripts/check-movements.mjs` | 14 yeni çıkış kontrolü; eski giriş kontrolleri korundu. |

Yeni npm paketi eklenmedi.

## Kararlar

- **Tek yol:** Çıkış için ayrı işlev veya bakiye güncellemesi yazılmadı. Tür yalnız yönü belirler; kaydedilen miktar her zaman pozitiftir.
- **Eş zamanlılık:** İşlev önce ürün satırını kilitler. Aynı ürüne gelen ikinci istek bekler ve kilidi alınca güncel stoğu okur. Farklı ürünler birbirini beklemez.
- **İki güvence:** Yetersiz stok, kilit altında okunan değerle reddedilir. Ayrıca tablodaki `products_stock_valid` kısıtı negatif bakiyeyi kabul etmez.
- **Ret:** Yetersiz stokta hareket kaydı da geri alınır. Kullanıcı o andaki gerçek stoğu ve girebileceği en yüksek miktarı görür.
- **Önizleme karar vermez:** Formdaki stok eskimiş olabilir. Yetersiz görünse de gönderim açıktır; son kararı veritabanı verir ve ret sonrası ekrandaki stok yenilenir.
- **Tekrar kontrolü önce gelir:** Kaydedilmiş bir çıkış, stok sonradan 0 olsa bile "yetersiz" değil "daha önce kaydedilmişti" yanıtı alır.
- **Görünüm:** Giriş yeşil ve `+`, çıkış mavi ve `−` ile gösterilir; tür adı her zaman yazılıdır.

## Gerçek doğrulama

Hepsi üretim derlemesi, gerçek PostgreSQL ve ayrı test ortamında çalıştı.

| Kontrol | Sonuç |
|---|---|
| Hareket kabulü | **42 kontrol** geçti: [kanıt](../dogrulama/faz-8/hareket-sonuclar.json). |
| T05 | 0 + 20 giriş − 7 çıkış = 13; iki doğru hareket. |
| T06 | Stok 5 iken 8 çıkış reddedildi; bakiye ve geçmiş aynı kaldı. Eskimiş önizlemeyle gönderilen çıkış da reddedildi. |
| T07, veritabanı | İki ayrı bağlantının aynı anda kilitte beklediği `pg_locks` ile görüldü. Biri kaydedildi, diğeri reddedildi; stok 1. |
| T07, hazırlanmış kilit olmadan | 30 yarışın hepsinde tek çıkış kaydedildi; stok 1. |
| T07, uygulama | Aynı yöneticinin iki ayrı oturumundan aynı anda gönderildi: biri kaydedildi, diğeri "Yetersiz stok" gördü. |
| Kalabalık istek | Stok 4 iken 10 eş zamanlı çıkışın 4'ü kaydedildi; stok 0. Karışık 10 giriş/çıkışta kayıt sırası bakiye sırasıyla aynı. |
| T08 (çıkış) | Tekrarlanan istek ve beş eş zamanlı eş istek stoğu bir kez düşürdü. |
| T09 (çıkış) | Farklı miktar, tür, açıklama veya ürünle aynı kimlik reddedildi; ilk sonuç korundu. |
| T10 (çıkış) | 0, negatif, ondalıklı ve sınır üstü miktar ile arşivli ürün reddedildi. |
| T11 (çıkış) | Bakiyeyi doğrudan yazma ve çıkış kaydı ekleme 42501 ile reddedildi. Oturumsuz, izinsiz ve yabancı kaynaklı istekler stoğu değiştirmedi. |
| Geri alma ve yanıt kaybı | Commit bozulduğunda ikisi birlikte geri alındı. Yanıtı kaybolan çıkış yeniden gönderilince ikinci kez düşmedi. |
| Önceki fazların tekrarı | T01–T02 [25](../dogrulama/faz-8/giris-tekrar-sonuclar.json), T24 [18](../dogrulama/faz-8/kategori-tekrar-sonuclar.json), ürün [24](../dogrulama/faz-8/urun-tekrar-sonuclar.json) kontrol geçti. |
| Birim testi | 64 test geçti. |
| Kalite | lint, typecheck, build ve `check:versions` ayrı ayrı geçti. |
| Geliştirme DB'si | Yeni migration uygulandı; tablolar önce ve sonra boştu. |

İlk iki çalıştırma test betiğindeki iki hata yüzünden durdu: yeniden gönderilen isteğin yanlış `content-type` sınırı ve `ç` harfinin tuş olarak gönderilememesi. Betik düzeltildi; uygulama kodu ve migration bu nedenle değişmedi. Son çalıştırma baştan sona geçti.

Görüntüler: [çıkış](../dogrulama/faz-8/cikis-1440.png), [dar çıkış](../dogrulama/faz-8/cikis-320.png), [sonuç](../dogrulama/faz-8/cikis-sonuc-1440.png), [dar sonuç](../dogrulama/faz-8/cikis-sonuc-320.png), [yetersiz stok](../dogrulama/faz-8/yetersiz-1440.png).

## Kalan sınırlar

- Düzeltme ve hareket geçmişi ekranı Faz 9'dadır. T08–T11 düzeltme türleri için henüz sınanmadı.
- Yanlış girilen bir hareket, Faz 9'daki düzeltme gelene kadar ekrandan düzeltilemez.
- Ürün seçimi düz bir listedir; arama Faz 10'dadır.
- Build, `src/lib/local/config.ts` için dosya izleme uyarısı vermeyi sürdürüyor; E'de ele alınmalı.
- Kalıcı yönetici hesabı henüz yok; kullanıcı kuracak.
- Supabase/uzak DB, ekran okuyucu ve Edge dışındaki tarayıcılar denenmedi.

## Faz 9 için not

Yeni migration'da aynı işlev genişletilir: `v_sign` hesabına `adjustment_in` için `1`, `adjustment_out` için `-1` eklenir. Yetersiz stok kontrolü yöne baktığı için düzeltme çıkışını da kapsar. Gerekçesiz düzeltmeyi `stock_movements_adjustment_reason_required` kısıtı zaten reddeder; `actions.ts` bu kısıt için Türkçe metin ister ve yetersiz stok metnindeki "çıkış" sözcüğü türe göre gözden geçirilmelidir. `movementTypes` ve `movementSigns` `src/lib/movements/input.ts` içindedir. `check-movements.mjs` içindeki kapalı tür kontrolü ve bakiye toplamı da güncellenmelidir.

## Git kaydı

Başlangıç: `bfe0987`, main, temiz çalışma ağacı. İçerik commit'i: **`be875ee7b12e8486b47efbeedfd12beb0fa56ac9`**, 28 dosya. `git push origin main` başarılı; uzak kimlik eşleşti. Bu bilgi ayrı kapanış commit'inde tutulur.

## Anlama sorusu ve sonraki iş

**Tek yöneticinin iki açık oturumu aynı son ürünü aynı anda çıkarmaya çalışırsa ne olur?** Öğrenci cevabı bekleniyor.

Sonraki iş yalnız yeni sohbette [D Faz 9 komutudur](../../prompts/faz-9-baslat.txt).
