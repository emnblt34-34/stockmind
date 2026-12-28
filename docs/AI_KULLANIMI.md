# Yapay zekâ kullanım kaydı ve özgünlük

Bu proje yapay zekâ yardımıyla geliştirildi. Planlama ChatGPT, arayüz tasarımı Stitch, kodlama Codex ve Claude Code ile yapıldı. Araçların sırası bir üstünlük ölçümü değildir.

**Fazlar nasıl yürütüldü?**

- Faz 1–4: her biri ayrı bir Codex sohbeti (15–18 Aralık 2026).
- Faz 5–10: her biri ayrı bir Claude Code sohbeti. Kullanıcı 25 Aralık 2026'da geliştirmeyi Claude'a aldı.
- Faz 11–15: kullanıcının 28 Aralık 2026 tarihli isteğiyle tek ana sohbetten başlatıldı. Her fazı ayrı bir yardımcı ajan yürüttü; ajanlar yalnız depodaki kayıtlarla ve kendi görev metniyle çalıştı.

| İş | Araç / model | Gerçek durum |
|---|---|---|
| Başlangıç planı ve prompt taslakları | ChatGPT | Taslak hazırlandı; öğrenci incelemesi bekliyor |
| A/B teknik hazırlığı | Codex (GPT-6 tabanlı; kesin alt sürüm görünmüyor) | Gerçek belge kontrolleri ve GitHub gönderimleri devir kayıtlarında |
| C sürüm/yol haritası hazırlığı | Codex, resmî dokümantasyon, npm/Git/Supabase CLI; kullanıcı panel doğrulaması | Paket çözümlemesi ve belge incelemesi yapıldı; kullanıcı SQL çıktısı ve proje adresiyle Supabase erişimi/PostgreSQL 17.12 doğrulandı; asistan CLI oturumu tamamlanmadı |
| Uygulama kodu, D Faz 1–4 | Codex (GPT-6 tabanlı) | Tamamlandı; devir kayıtlarında |
| Uygulama kodu ve testler, D Faz 5 | Claude Code (Claude Opus 5.6) | Tamamlandı; [devir](devir/faz-5.md). Kullanıcı 25 Aralık 2026'da geliştirmeyi Claude'a aldı |
| Uygulama kodu ve testler, D Faz 6 | Claude Code (Claude Opus 5.6) | Tamamlandı; [devir](devir/faz-6.md) |
| Uygulama kodu ve testler, D Faz 7 | Claude Code (Claude Opus 5.6) | Tamamlandı; [devir](devir/faz-7.md) |
| Uygulama kodu ve testler, D Faz 8 | Claude Code (Claude Opus 5.6) | Tamamlandı; [devir](devir/faz-8.md) |
| Uygulama kodu ve testler, D Faz 9 | Claude Code (Claude Opus 5.6) | Tamamlandı; [devir](devir/faz-9.md) |
| Uygulama kodu ve testler, D Faz 10 | Claude Code (Claude Opus 5.6) | Tamamlandı; [devir](devir/faz-10.md) |
| Uygulama kodu ve testler, D Faz 11 | Claude Code (Claude Opus 5.6); ana sohbetten başlatılan yardımcı ajan | Tamamlandı; [devir](devir/faz-11.md) |
| Uygulama kodu ve testler, D Faz 12 | Claude Code (Claude Opus 5.6); ana sohbetten başlatılan yardımcı ajan | Tamamlandı; [devir](devir/faz-12.md) |
| Uygulama kodu ve testler, D Faz 13 | Claude Code (Claude Opus 5.6); ana sohbetten başlatılan yardımcı ajan | Tamamlandı; [devir](devir/faz-13.md) |
| Uygulama kodu ve testler, D Faz 14 | Claude Code (Claude Opus 5.6); ana sohbetten başlatılan yardımcı ajan | Tamamlandı; [devir](devir/faz-14.md) |
| Bütünleşik test ve düzeltmeler, D Faz 15 | Claude Code (Claude Opus 5.6); ana sohbetten başlatılan yardımcı ajan | Tamamlandı; [devir](devir/faz-15.md) |
| Arayüz tasarımı | Stitch; kullanıcı dışa aktardı, Codex inceledi | Tamamlandı; [tasarım kaydı](tasarim/README.md) |
| D sonrası geliştirme: yeni özellikler, görünüm, güvenlik denemesi | Claude Code (Claude Opus 5.6) | Tamamlandı; [kayıt](devir/gelistirme-1.md) |
| Güvenlik incelemesi, yalnız okuma | Claude Code (Claude Opus 5.6); kodu yazan sohbeti görmeyen yardımcı ajan | Tamamlandı; iki düşük öncelikli bulgu düzeltildi |
| İkinci kod incelemesi | Claude Opus 5.5 isteğe bağlı | Henüz yapılmadı |
| Fonksiyonel testler | Fazı yürüten araç yazdı ve çalıştırdı; Playwright, PostgreSQL, Vitest | T01–T21 ve T24–T35 yerelde geçti; [test planı](TEST_PLANI.md) |

Testleri kodu yazan yapay zekâ hazırladı. Güvenlik incelemesi de aynı modelin ayrı bir ajanıyla yapıldı; bağımsız bir insan incelemesi yapılmadı. Öğrenci, kullandığı desteği saklamadan yazmalı; yapmadığı test/saha çalışmasını veya anlamadığı kodu açıklamış gibi göstermemelidir. Öğretmen imzası ve özgünlük beyanı otomatik doldurulmaz.

İki kodlama asistanı aynı dal ve aynı dosyalarda eş zamanlı yazmamalıdır. İkinci inceleme görevinde yalnız okuma kullanılır; düzeltme ana geliştirme akışında yapılır.

C kontrolünde Claude Opus 5.5'in resmî duyurusu doğrulandı; hesap erişimi veya gerçek kullanım doğrulanmadı. AI araçlarının varlığı, uygulamanın paket sürümü veya çalışan ürün kanıtı sayılmaz. C'deki geçici bağımlılık çözümlemesi, npm audit ve belge denetimleri uygulama fonksiyon testi değildir.
