# C - Yol haritası, sürümler ve AI kuralları

- Numaralı geliştirme fazı: Hayır
- Teknik durum: TAMAMLANDI
- Danışman değerlendirmesi: INCELENMEDI
- Güncelleme: 11 Aralık 2026; teknik hazırlık 8 Aralık'ta, teslim paket kontrolü 11 Aralık'ta tamamlandı.

## Hedef

Yalnız D'de yürütülecek 15 fazı, kesin teknoloji sürümlerini ve AI kurallarını hazırlamak.

## Ön koşul ve okunacaklar

DURUM.md ve docs/devir/asama-B.md içindeki B sonucunu kontrol et.

- ROADMAP.md
- docs/TEKNOLOJILER.md
- docs/KALITE_ILKELERI.md

## Yapılacaklar

- [x] D'ye ait 15 ayrı faz dosyasının ve 15 başlangıç promptunun varlığını ve sırasını denetle.
- [x] Node.js, Next.js, React, TypeScript, Tailwind ve kullanılacak test/SDK araçlarının uyumlu kararlı tam sürümlerini resmî kaynaklardan doğrula; aday tabloyu kesin karar tablosuna çevir.
- [x] Gerçekte kurulu Node/npm sürümlerini kaydet. Desteklenen Node ana sürümünü yerel ve hedef dağıtım ortamında eşleştir.
- [x] Supabase geliştirme projesi ve yetkili hesap erişimini hazırla; kullanılan PostgreSQL sürümünü gerçekte gözleyerek kaydet. Bu adımda iş tabloları henüz uygulanmayacak.
- [x] Güvenlik, performans, UX ve ön yüz kalitesi kurallarını AGENTS.md ile tutarlı hale getir.
- [x] Bağımlılık kilit dosyasının D'nin 2. fazındaki kurulumda üretileceğini açıkça kaydet; henüz yoksa üretilmiş gibi gösterme.

Geçici Node 24.23.0 / npm 11.21.3 ortamında 16 paket sıkı engine/peer kontrolüyle çözümlendi; npm audit 0 bilinen açık bildirdi. Proje kökünde uygulama veya gerçek kilit dosyası oluşturulmadı. Supabase projesi ulebuqbhambulpkmewkg ve PostgreSQL 17.12 / 170012, kullanıcının yetkili panelindeki sorgu çıktısı ve proje adresiyle doğrulandı. Asistan CLI/MCP erişimi ayrıca D Faz 3 öncesinde hazırlanacak; bu sorgu araç tarafından çalıştırılmış sayılmaz. Kanıtlar: [sürüm kararı](../docs/TEKNOLOJILER.md), [doğrulama kaydı](../docs/dogrulama/asama-C-surumler.json), [Supabase hazırlığı](../docs/SUPABASE_HAZIRLIK.md).

## Kabul ölçütleri

- [x] Kesin sürüm tablosu ve doğrulama tarihi dolu; sürüm seçimi bekleyen bileşen C için açık engel olarak listeli.
- [x] Her faz TODO, kabul ölçütü ve ayrı sohbet başlangıç komutu içeriyor.
- [x] Dört kalite ilkesi hem yol haritasında hem AI kurallarında bulunuyor.
- [x] GitHub belgeleri güncel; C danışman onayı ayrıca bekliyor.

## Kapsam sınırı

11 Aralık teslim eki: 15 faz planı, 15 başlangıç promptu ve yalnız gerekli C belgeleri StockMind_C_Bolumu_Teslim.zip içinde toplandı. Kullanıcının birleştirilmiş Word'ü baytları değiştirilmeden yol_haritası_sohbeti.docx adıyla köke kondu; SHA-256 eşleşti. [Teslim kontrol kaydı](../docs/teslim/C_TESLIM_KONTROL.md) C-a–C-e kanıtlarını ve gerçek kontrolleri içerir.

Tüm fazları aynı sohbette çalıştırma; uygulama işlevlerini bu aşamada geliştirme.

## Başlangıç

[C başlangıç promptu](../prompts/asama-C-baslat.txt)

## Kapanış

Gerçek sonucu docs/devir/asama-C.md içine yaz; DURUM.md, ROADMAP.md ve bu aşamanın durum/TODO alanlarını güncelle. Başarıda prompts/faz-1-baslat.txt dosyasının TAM içeriğini kopyalanabilir kod bloğunda ver; sonraki işi kendiliğinden başlatma. Engel varsa aynı aşamaya devam komutu ver. Öğretmen onayını teknik sonuçtan ayrı tut.
