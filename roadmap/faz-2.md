# Faz 2 - Yerelde çalışan uygulama iskeleti

- Resmî değerlendirme: D
- Teknik durum: TAMAMLANDI
- Danışman değerlendirmesi: INCELENMEDI

## Hedef

C'de seçilen sürümlerle yerelde açılan web uygulaması temelini kurmak.

## Ön koşul ve okunacaklar

Önceki çalışma noktasını docs/devir/faz-1.md dosyasından doğrula. Önceki faz teknik olarak tamamlanmadıysa yeni fazı başlatma.

AGENTS.md ve DURUM.md yanında yalnız gerekli belgeler:

- docs/TEKNOLOJILER.md
- docs/tasarim/README.md

## Yapılacaklar

- [x] C'de seçilen kesin sürümlerle Next.js iskeletini ekle; mevcut hazırlık belgelerini ve AI kurallarını koru.
- [x] Tek npm kilit dosyası üret; çözülen sürümleri teknoloji belgesiyle karşılaştır.
- [x] Node 24.23.0 / npm 11.21.3 hedefini etkin ortamda doğrula; .nvmrc ve Vercel için engines.node 24.x ayarını eşleştir. Gerekirse sürüm değişikliğini açıkça kaydet.
- [x] Biome lint, TypeScript typecheck ve Next build komutlarını ayrı tanımla; üç kontrolü gerçek iskelet üzerinde çalıştır. Geçici C kilidini proje kilidi olarak kopyalama.
- [x] Stitch tasarımına uygun ortak sayfa çerçevesi, navigasyon ve temel bileşenleri oluştur.
- [x] Sır içermeyen .env.example ekle; yerel sır dosyalarını sürüm kontrolünden dışla.
- [x] Yerel geliştirme sunucusunu aç ve gerçekten denenen komutları README'ye yaz.

## Kabul ölçütleri

- [x] Yerel ana sayfa açılıyor; kurulum/çalıştırma hataları giderilmiş.
- [x] Kilit dosyası ve kullanılan sürümler kayıtlı; hazırlık belgeleri korunmuş.
- [x] npm run lint, npm run typecheck ve npm run build gerçek iskelette başarılı; C'de seçilen tam paket sürümleriyle farklar açıklanmış.
- [x] Temel gezinme ve dar ekran çerçevesi kullanılabilir.

## Dört kalite odağı

- Güvenlik: Parola/secret/service-role anahtarları tarayıcı paketinde yok.
- Performans ve hız: Ayrı backend veya mikroservis eklenmiyor.
- Kullanıcı deneyimi: Ortak sayfa çerçevesi ve navigasyon anlaşılır.
- Ön yüz kalitesi: Seçilen Stitch tasarım kuralları temel bileşenlere aktarılıyor.

## Kapsam sınırı

Veritabanı iş tablolarını veya stok özelliklerini bu fazda tamamlama.

## Öğrenme kontrolü

Uygulama iskeleti ile çalışan bir iş özelliğinin farkı nedir?

## Bu fazı yeni sohbette başlat

[Başlangıç promptu](../prompts/faz-2-baslat.txt)

## Kapanış ve devir

docs/devir/faz-2.md, DURUM.md, ROADMAP.md ve bu dosyanın Teknik durum/TODO alanlarını gerçek sonuçla güncelle. Başarıda prompts/faz-3-baslat.txt dosyasının TAM içeriğini yeni sohbet için kod bloğunda ver ve dur. Öğretmen onayı ayrıca kaydedilir. Engel varsa aynı fazın devam promptu verilir.

## Gerçek sonuç — 18 Aralık 2026

16 doğrudan paket C ile birebir aynı. Node 24.23.0 / npm 11.21.3 yalnız oturumda etkinleştirildi; sistem geneli değiştirilmedi. Yeni kilitle npm ci, ayrı lint/typecheck/build ve Playwright/Edge üzerinden dört sayfa × dört genişlik kontrolü geçti. Menü, klavye odağı, 404 dönüşü ve Inter yüklemesi doğrulandı. AGENTS.md ve Faz 1 tasarım kaynakları korundu. Açık teknik engel yok; DB, oturum ve stok işlemleri bu fazın dışında. Ayrıntı ve sınırlamalar: [devir kaydı](../docs/devir/faz-2.md). Danışman değerlendirmesi ve öğrenci cevabı bekliyor.
