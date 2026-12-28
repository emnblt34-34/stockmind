# Yapay zekâ kullanım kaydı ve özgünlük

Önerilen iş bölümü: ChatGPT ile planlama/rehberlik; Codex ile asıl kodlama; Stitch ile arayüz tasarımı; ihtiyaç halinde Claude Opus 5.5 ile ikinci inceleme. Bu görev dağılımı, bir modelin her koşulda diğerinden üstün olduğuna ilişkin ölçüm değildir.

Bu hazırlık paketinin taslağı 7 Aralık 2026'da yapay zekâ yardımıyla hazırlanmıştır. Son düzeltmeyle yalnız D altında 15 faz tanımlanmıştır; A/B/C/E/F bu sayıya dahil değildir. Uygulama geliştirme fazları henüz yürütülmemiştir. Öğrencinin derste yaptığı işler, gerçek araç/model adları ve doğrulamalar faz devir kayıtlarına eklenecektir.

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
| Arayüz tasarımı | Stitch önerildi | Henüz üretilmedi |
| İkinci kod incelemesi | Claude Opus 5.5 isteğe bağlı | Henüz yapılmadı |
| Fonksiyonel testler | İlgili fazda seçilen araç | Henüz çalıştırılmadı |

Öğrenci, kullandığı desteği saklamadan yazmalı; yapmadığı test/saha çalışmasını veya anlamadığı kodu açıklamış gibi göstermemelidir. Öğretmen imzası ve özgünlük beyanı otomatik doldurulmaz.

İki kodlama asistanı aynı dal ve aynı dosyalarda eş zamanlı yazmamalıdır. İkinci inceleme görevinde yalnız okuma kullanılır; düzeltme ana geliştirme akışında yapılır.

C kontrolünde Claude Opus 5.5'in resmî duyurusu doğrulandı; hesap erişimi veya gerçek kullanım doğrulanmadı. AI araçlarının varlığı, uygulamanın paket sürümü veya çalışan ürün kanıtı sayılmaz. C'deki geçici bağımlılık çözümlemesi, npm audit ve belge denetimleri uygulama fonksiyon testi değildir.
