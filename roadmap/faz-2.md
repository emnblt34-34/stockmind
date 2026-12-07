# Faz 2 - Yerelde çalışan uygulama iskeleti

- Resmî değerlendirme: D
- Teknik durum: PLANLANDI
- Danışman değerlendirmesi: INCELENMEDI

## Hedef

C'de seçilen sürümlerle yerelde açılan web uygulaması temelini kurmak.

## Ön koşul ve okunacaklar

Önceki çalışma noktasını docs/devir/faz-1.md dosyasından doğrula. Önceki faz teknik olarak tamamlanmadıysa yeni fazı başlatma.

AGENTS.md ve DURUM.md yanında yalnız gerekli belgeler:

- docs/TEKNOLOJILER.md
- docs/tasarim/README.md

## Yapılacaklar

- [ ] C'de seçilen kesin sürümlerle Next.js iskeletini ekle; mevcut hazırlık belgelerini ve AI kurallarını koru.
- [ ] Tek npm kilit dosyası üret; çözülen sürümleri teknoloji belgesiyle karşılaştır.
- [ ] Stitch tasarımına uygun ortak sayfa çerçevesi, navigasyon ve temel bileşenleri oluştur.
- [ ] Sır içermeyen .env.example ekle; yerel sır dosyalarını sürüm kontrolünden dışla.
- [ ] Yerel geliştirme sunucusunu aç ve gerçekten denenen komutları README'ye yaz.

## Kabul ölçütleri

- [ ] Yerel ana sayfa açılıyor; kurulum/çalıştırma hataları giderilmiş.
- [ ] Kilit dosyası ve kullanılan sürümler kayıtlı; hazırlık belgeleri korunmuş.
- [ ] Temel gezinme ve dar ekran çerçevesi kullanılabilir.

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
