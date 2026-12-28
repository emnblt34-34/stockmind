# D Faz 7 devir kaydı

- Ana aşama: **D — DEVAM_EDIYOR**.
- D faz numarası: **7 — TAMAMLANDI, gerçek yerel kapsam**.
- Tarih: 28 Aralık 2026, Europe/Istanbul.
- Danışman değerlendirmesi: **INCELENMEDI**; öğrenci cevabı bekleniyor.
- Araç/model: Claude Code (Claude Opus 5.6), PowerShell, Git Bash, Node/npm, PostgreSQL 17.12, Playwright/Edge, Vitest, Biome, TypeScript, Git. Alt ajan kullanılmadı.

## Yapılanlar

| Dosya/grup | Sonuç |
|---|---|
| `supabase/migrations/20261228010000_stock_receipts.sql` | `record_stock_movement` işlevi: hareketi ekler ve bakiyeyi aynı işlemde artırır. Önceki migration'lar değişmedi. |
| `src/lib/movements` | Hareket doğrulaması (saf modül ve birim testi) ve veri işlemleri. |
| `src/app/(protected)/hareketler`, `src/components/movements` | Hareket formu, işlem önizlemesi, sonuç ve hata metinleri. |
| `src/lib/validation/whole-number.ts` | Tam sayı kuralı ürün modülünden buraya taşındı; ürün eşikleri ve hareket miktarı ortak kullanır. |
| Ürün sayfaları, panel ve üst bilgi | Harekete giden bağlantılar; "henüz açık değil" metinleri güncellendi. |
| `scripts/check-movements.mjs`; `local-test.ps1`, `local-auth.ps1` | Hareket kabul betiği ve `TestMovements` takımı. |

Yeni npm paketi eklenmedi.

## Kararlar

- **Tek yol:** `stockmind_app` rolüne tablolarda yeni yazma izni verilmedi. Rol yalnız işlevi çalıştırabilir. İşlev `SECURITY DEFINER` olduğu için izni kendi içinde yeniden denetler, işlemi yapan kişiyi oturumdan alır ve `search_path` değeri boştur.
- **Sıra:** Önce ürün satırı kilitlenir, sonra işlem kimliğine bakılır, sonra hareket yazılır, en son bakiye artar. Bir adım başarısız olursa hepsi geri alınır.
- **Tekrar gönderim:** Aynı kimlik ve aynı içerik yeni kayıt açmaz; güncel stok gösterilir. Aynı kimlik ve farklı içerik reddedilir.
- **Belirsiz sonuç:** Yanıt kaybolursa form aynı işlem kimliğini korur ve bilgileri değiştirmeden yeniden kaydetmeyi önerir. Kayıt zaten oluştuysa ikinci kez eklenmez.
- **Açılış stoğu:** Ürünün yalnız ilk hareketi olabilir. Önceki kural "en fazla bir açılış" idi; girişten sonra yapılan açılış anlamsız olacağı için daraltıldı ve [iş kurallarına](../IS_KURALLARI.md) yazıldı.
- **Hareket zamanı:** Kilitten sonraki saat yazılır. Böylece bir ürünün hareket sırası, bakiyenin değişme sırasıyla aynıdır.
- **Tür seçimi:** Varsayılan tür yoktur; kayıt sonradan değiştirilemediği için kullanıcı türü bilerek seçer.

## Gerçek doğrulama

Hepsi üretim derlemesi, gerçek PostgreSQL ve ayrı test ortamında çalıştı.

| Kontrol | Sonuç |
|---|---|
| Hareket kabulü | **28 kontrol** geçti: [kanıt](../dogrulama/faz-7/hareket-sonuclar.json). |
| Stok 0 + 20 giriş | Bakiye 20, tek hareket; kişi, tür, miktar ve açıklama doğru. |
| T08 | Tarayıcının gerçek isteği yeniden gönderildi, beş eş istek aynı anda gönderildi, düğmeye iki kez basıldı: her durumda tek artış. |
| T09 | Farklı miktar, tür, açıklama veya ürünle aynı kimlik reddedildi; bakiye ve hareket değişmedi. |
| T10 (giriş) | 0, negatif, ondalıklı ve sınır üstü miktar; arşivli ve silinmiş ürün reddedildi. |
| T11 (giriş) | Bakiyeyi veya hareketi doğrudan yazma, değiştirme ve silme 42501 ile reddedildi. |
| Geri alma | Hareket yazıldıktan sonra bakiye reddedildi; ayrıca ikisi de yazıldıktan sonra commit bilerek bozuldu. İki durumda da ikisi birlikte geri alındı. |
| Yanıt kaybı | Kayıt oluştuktan sonra bağlantı kesildi; yeniden gönderim stoğu ikinci kez artırmadı. |
| Eş zamanlı 10 giriş | Hepsi sayıldı; kayıt sırası bakiye sırasıyla aynı. |
| Yetki | Oturumsuz, izinsiz, izni kaldırılmış ve yabancı kaynaklı istekler reddedildi. İşlevi yalnız `authenticated` rolü çalıştırabilir. |
| Önceki fazların tekrarı | T01–T02 [25](../dogrulama/faz-7/giris-tekrar-sonuclar.json), T24 [18](../dogrulama/faz-7/kategori-tekrar-sonuclar.json), ürün [24](../dogrulama/faz-7/urun-tekrar-sonuclar.json) kontrol geçti. |
| Birim testi | 63 test geçti. |
| Kalite | lint, typecheck, build ve `check:versions` ayrı ayrı geçti. |
| Geliştirme DB'si | Yeni migration uygulandı; tablolar önce ve sonra boştu. |

Görüntüler: [form](../dogrulama/faz-7/hareket-1440.png), [dar form](../dogrulama/faz-7/hareket-320.png), [sonuç](../dogrulama/faz-7/sonuc-1440.png), [dar sonuç](../dogrulama/faz-7/sonuc-320.png), [miktar hatası](../dogrulama/faz-7/miktar-hata-1280.png), [belirsiz sonuç](../dogrulama/faz-7/sonuc-belirsiz-1280.png).

## Kalan sınırlar

- Çıkış Faz 8'de, düzeltme ve hareket geçmişi ekranı Faz 9'dadır. T08–T11 bu türler için henüz sınanmadı.
- Yanlış girilen bir giriş, Faz 9'daki düzeltme gelene kadar ekrandan düzeltilemez.
- Ürün seçimi düz bir listedir; arama Faz 10'dadır.
- Build, `src/lib/local/config.ts` için dosya izleme uyarısı vermeyi sürdürüyor; E'de ele alınmalı.
- Kalıcı yönetici hesabı henüz yok; kullanıcı kuracak.
- Supabase/uzak DB, ekran okuyucu ve Edge dışındaki tarayıcılar denenmedi.

## Faz 8 için not

Yeni migration'da `create or replace function` ile aynı işlev genişletilir. `v_sign` hesabına `out` için `-1` eklenir; kilit, tekrar kontrolü ve yazma sırası aynı kalır. Yetersiz stokta `products_stock_valid` kısıtı devreye girer; `actions.ts` bu kısıtı şimdi "sınırı aşıyor" diye çevirir, çıkışta metin türe göre ayrılmalıdır. Tür listesi `src/lib/movements/input.ts` içindedir. Formun önizlemesi ve `check-movements.mjs` içindeki kapalı tür kontrolü de güncellenmelidir.

## Git kaydı

Başlangıç: `e4008f2`, main, temiz çalışma ağacı. İçerik commit'i: **`93dfb99f19292c32d1297eb870ffc7644119ee6a`**, 39 dosya. `git push origin main` başarılı; uzak kimlik eşleşti. Bu bilgi ayrı kapanış commit'inde tutulur.

## Anlama sorusu ve sonraki iş

**Bakiye değişip hareket kaydı yazılamazsa tutarlılığı nasıl koruruz?** Öğrenci cevabı bekleniyor.

Sonraki iş yalnız yeni sohbette [D Faz 8 komutudur](../../prompts/faz-8-baslat.txt).
