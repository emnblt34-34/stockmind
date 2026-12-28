# D Faz 6 devir kaydı

- Ana aşama: **D — DEVAM_EDIYOR**.
- D faz numarası: **6 — TAMAMLANDI, gerçek yerel kapsam**.
- Tarih: 28 Aralık 2026, Europe/Istanbul.
- Danışman değerlendirmesi: **INCELENMEDI**; öğrenci cevabı bekleniyor.
- Araç/model: Claude Code (Claude Opus 5.6), PowerShell, Git Bash, Node/npm, PostgreSQL 17.12, Playwright/Edge, Vitest, Biome, TypeScript, Git. Alt ajan kullanılmadı.

## Yapılanlar

| Dosya/grup | Sonuç |
|---|---|
| `src/app/(protected)/urunler`: `page.tsx`, `yeni`, `[id]`, `actions.ts` | Ürün listesi, ekleme, düzenleme, arşivleme ve arşivden çıkarma. |
| `src/components/products` | Ürün tablosu (dar ekranda kart), ürün formu, arşiv bölümü. |
| `src/components/ui/field.tsx`, `notice.tsx`, `badge.tsx` | Ortak alan (etiket, açıklama, hata), sonuç metni ve etiket. Kategori sayfası da aynı sonuç bileşenini kullanır. |
| `src/lib/products`, `src/lib/validation/name.ts` | Doğrulama (saf modül ve birim testi) ve veri işlemleri. Kategori ve ürün adı aynı kuralı paylaşır. |
| `supabase/migrations/20261228000000_product_management.sql` | Ürün yazma izinleri, RLS politikaları, ad kısıtı, arşivli ürüne hareket yasağı. Önceki migration'lar değişmedi. |
| `scripts/check-products.mjs`; `local-test.ps1`, `local-auth.ps1` | Ürün kabul betiği ve `TestProducts` takımı. |

Yeni npm paketi eklenmedi.

## Kararlar

- **SKU:** Dış boşluk silinir, yalnız `a–z` büyük harfe çevrilir. İç boşluk, Türkçe harf ve diğer işaretler reddedilir; sessizce başka bir koda dönüştürülmez. Benzersizliğe DB karar verir. Arşivdeki ürünün kodu da yeniden kullanılamaz.
- **Sayılar:** Minimum stok, tedarik ve güvenlik günü 0 veya pozitif tam sayıdır. `1.000` gibi noktalı yazım belirsiz olduğu için reddedilir. Yeni üründe alanlar boş gelir; unutulan değer sessizce 0 sayılmaz.
- **Stok:** Formda stok alanı yoktur. `stockmind_app` rolünün `current_stock` yazma izni de yoktur.
- **Silme yok, arşiv var:** Hareketi olmayan ürün de silinmez. Arşivleme geri alınabildiği için onay sorulmaz. "Arşivden çıkar" Faz 1 tasarımında vardı.
- **Arşivli ürün:** Bilgileri düzenlenebilir; böylece kategorisi değiştirilip eski kategori silinebilir. Yeni hareketi DB tetikleyicisi reddeder. Tetikleyici ürün satırını kilitler, bu yüzden aynı anda yapılan arşivleme atlatılamaz.
- **Maliyet:** Gösterilmediği için alan eklenmedi.

## Gerçek doğrulama

| Kontrol | Sonuç |
|---|---|
| Ürün kabulü (T03, T04'ün ürün alanları, arşiv, yetki) | **24 kontrol** geçti: [kanıt](../dogrulama/faz-6/urun-sonuclar.json). |
| Yetkisiz istek | Tarayıcının gerçek ekleme isteği oturumsuz, izinsiz, izni kaldırılmış ve yabancı kaynaklı olarak tekrar gönderildi; kayıt oluşmadı. Aynı istek izinli yöneticiyle çalıştı. Düzenleme ve arşivleme de izin kaldırılınca durdu. |
| DB rolü | Stok, kimlik ve tarih yazma, silme ve hareket ekleme 42501; bozuk değerler 23514; tekrar SKU 23505. |
| Arşiv ve geçmiş | Arşivleme sonrası stok ve hareket satırı aynı kaldı. Yeni hareket DB sahibinden bile reddedildi. |
| T24 tekrarı | **18 kontrol** geçti: [kanıt](../dogrulama/faz-6/kategori-tekrar-sonuclar.json). |
| T01–T02 tekrarı | **25 kontrol** geçti: [kanıt](../dogrulama/faz-6/giris-tekrar-sonuclar.json). |
| Birim testi | 50 test geçti. |
| Kalite | lint, typecheck, build ve `check:versions` ayrı ayrı geçti. |
| Geliştirme DB'si | Yeni migration uygulandı; tablolar önce ve sonra boştu. |

Görüntüler: [liste](../dogrulama/faz-6/urunler-1440.png), [dar liste](../dogrulama/faz-6/urunler-320.png), [düzenleme](../dogrulama/faz-6/urun-duzenle-1440.png), [dar düzenleme](../dogrulama/faz-6/urun-duzenle-320.png), [alan hataları](../dogrulama/faz-6/form-hata-1280.png).

T24 betiğinde bir beklenti değişti. Eski betik yöneticinin ürün ekleyememesini bekliyordu; Faz 6 bunu bilerek açtı. Kontrol artık stok miktarıyla ürün eklemenin reddedildiğini sınıyor.

## Kalan sınırlar

- Testteki stok hareketi DB yöneticisinin eklediği sentetik kayıttır. Hareket ekranı ve atomik işlem Faz 7'dedir; T04 ve T10'un hareket miktarı bölümü henüz sınanmadı.
- Liste bütün ürünleri getirir. Arama, filtre ve sayfalama Faz 10'da; kritik stok göstergesi Faz 11'dedir.
- Aynı ürün iki pencerede düzenlenirse son kayıt geçerli olur.
- Build, `src/lib/local/config.ts` için dosya izleme uyarısı verir. Dosya bu fazda değişmedi; E'de yerel ayar kaldırılırken ele alınmalı.
- Kalıcı yönetici hesabı henüz yok; kullanıcı kuracak.
- Supabase/uzak DB, ekran okuyucu ve Edge dışındaki tarayıcılar denenmedi.

## Faz 7 için not

Hareket işlemi önce ürün satırını kilitlemeli (`for update` veya `for no key update`), sonra hareketi eklemeli. Arşivli üründe DB `23514` ve `stock_movements_product_active` kısıt adını döndürür.

## Git kaydı

Başlangıç: `4f779a5`, main, temiz çalışma ağacı. İçerik commit'i: **`8e8a5e650055f565812cb3a8732686894976f3e4`**, 40 dosya. `git push origin main` başarılı; uzak kimlik eşleşti. Bu bilgi ayrı kapanış commit'inde tutulur.

## Anlama sorusu ve sonraki iş

**Bir ürünün stok miktarını neden ürün bilgisi formundan değiştirmiyoruz?** Öğrenci cevabı bekleniyor.

Sonraki iş yalnız yeni sohbette [D Faz 7 komutudur](../../prompts/faz-7-baslat.txt).
