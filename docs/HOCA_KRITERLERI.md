# Öğretmen şablonuyla eşleştirme

Kaynak: [Final_Proje_Dosyasi_Sablonu.pdf](teslim/Final_Proje_Dosyasi_Sablonu.pdf), 3 sayfa. İlk sayfa künye; ikinci A-D; üçüncü E-F ve imzalar. Bu belge öğretmenin imzalı formunun yerine geçmez.

**Son düzeltme:** A/B/C hazırlık ve E/F teslim işleri numaralı fazlardan çıkarıldı. Yalnız D altında 15 geliştirme fazı var. PDF'de 15 sayısı yazılı değildir; sayı kullanıcının son açıklamasına göre belirlenmiştir.

| Kod | Şablondaki beklenti | Karşılığı / kanıt | Şu an |
|---|---|---|---|
| A | Kapak, klasör hiyerarşisi, GitHub, dokümantasyon | asamalar/A.md; README ve gerçek depo | Teknik hazırlık tamamlandı; künye alanları kullanıcıya, depo erişimi ve değerlendirme öğretmene bağlı |
| B | Makalede problem, mimari, hedef kitle, kazanımlar | asamalar/B.md; PROJE_MAKALESI.md; docs/devir/asama-B.md | Belge ve kapsam kontrolleri tamamlandı; öğrenciyle inceleme/sözlü anlatım ve danışman değerlendirmesi bekliyor |
| C-a | Faz faz TODO biçiminde .md yol haritası | ROADMAP.md; roadmap/faz-1.md ... faz-15.md | 15 faz/prompt sırası ve TODO/kabul yapısı denetlendi; 15 dosyanın durumu devir kayıtlarıyla eşleşiyor |
| C-b | Teknoloji ve sürümler net | C; docs/TEKNOLOJILER.md; docs/dogrulama/asama-C-surumler.json | 16 tam paket sürümü/Node/npm ve geçici çözümleme hazır; proje ve PostgreSQL 17.12 kullanıcı panelindeki gerçek sorguyla doğrulandı |
| C-c | Her faz ayrı ve token dostu dosya | D için 15 ayrı faz dosyası; seçici bağlam | 15 ayrı dosya, önceki devir ve sonraki prompt bağlantıları kontrol edildi |
| C-d | Güvenlik, performans/hız, UX ve ön yüz kalitesi | ROADMAP.md, AGENTS.md, kalite ilkeleri | Faz/test eşleşmeleri netleştirildi; uygulama kanıtları docs/TEST_PLANI.md içinde |
| C-e | GitHub yüklemesi ve düzenli geliştirme | A/C hazırlığı, D boyunca gerçek commit/push | A/B ve C hazırlık gönderimleri doğrulandı; C commit bb96839, kapanış ayrı commit ile kaydedilir; D'nin 15 fazının commit'leri devir kayıtlarında |
| D-a | Her faz ayrı AI sohbetinde | D Faz 1-15; docs/devir/faz-N.md | Faz 1–4 Codex, Faz 5–10 Claude: her biri ayrı sohbet. Faz 11–15, kullanıcının isteğiyle tek ana sohbetten başlatılan, her faz için ayrı yardımcı ajanla yürütüldü. Bunun şartı karşılayıp karşılamadığına öğretmen karar verir |
| D-b | Sıralı fazlar ve yerelde hatasız sistem | D Faz 2-15; DURUM ve çalışma kayıtları | 15 faz sırayla yerelde tamamlandı; danışman değerlendirmesi bekliyor |
| D-c | Fonksiyonel ve uç durum kontrolü | İlgili D fazlarında test; D Faz 15 bütünleşik kontrol | T01–T21 ve T24–T27 yerelde geçti; T22 E'de, T23 F'de. docs/devir/faz-15.md |
| E | Production build, .env, DB geçişleri | asamalar/E.md; üretim hazırlığı kanıtı | D15 sonrasında, numaralı faz değil |
| F | Canlı sistem, SSL, alan adı ve tüm işlevler | asamalar/F.md; gerçek URL/canlı kontrol | E sonrasında, numaralı faz değil |

## Açık noktalar

- Ayrı sohbet şartı PDF'de açıkça yazılıdır. D15 sonunda tüm proje tamamlanmış sayılmaz; E ve F kalır.
- Yüklenen kopyada öğrenci/proje alanları boş; danışman Öğr. Gör. Celal DEMİR olarak basılıdır.
- Ders adı/kodu, teslim tarihi ve kişisel künye bilgileri tahmin edilmez.
- F'nin alan adı yönlendirmesi şartında platform alt alan adının yeterliliğini öğretmen belirler.
- AI yardımı, gerçek kontroller ve öğrenci katkısı dürüstçe kaydedilir; imza/onay otomatik doldurulmaz.
- Kapak ile README aynı bilgileri taşımalıdır; depo kullanıcının isteğiyle herkese açıktır.
