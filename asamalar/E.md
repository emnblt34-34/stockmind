# E - Üretim ortamına hazırlık

- Numaralı geliştirme fazı: Hayır
- Teknik durum: PLANLANDI
- Danışman değerlendirmesi: INCELENMEDI

## Hedef

Uygulamayı güvenli ve tekrarlanabilir canlı dağıtıma hazırlamak.

## Ön koşul ve okunacaklar

DURUM.md ve docs/devir/faz-15.md içindeki D tamamlanma/yerel doğrulama sonucunu kontrol et.

- docs/TEKNOLOJILER.md
- docs/TEST_PLANI.md
- docs/LOCAL_GELISTIRME.md
- docs/SUPABASE_HAZIRLIK.md
- docs/VERITABANI_MODELI.md
- docs/DAGITIM.md

## Yapılacaklar

- [ ] D Faz 15 devrini esas al. Gerçek Supabase geliştirme hedefini, sürümü, bölgeyi, izinleri ve migration geçmişini doğrula. Yereldeki test kimliklerini, parolaları veya `supabase/local/` dosyalarını buluta taşıma.
- [ ] Ortak migration planını incele ve uzak geliştirme ortamında doğrula. Türkçe kategori karşılaştırmasını, RLS'yi, tablo ve işlev izinlerini kontrol et.
- [ ] Supabase Auth ile giriş, çıkış ve tek yönetici iznini bağla. Uzak yapılandırma eksikse yerel oturuma otomatik geçme. Mevcut hareketlerin kullanıcı bağlantılarını koru.
- [ ] Uzak geliştirme ortamında T01–T02, anonim HTTP, eş zamanlı çıkış, tekrar gönderim ve geri alma kontrollerini sentetik verilerle tekrarla. Sonuçları yerel kanıtlardan ayrı kaydet.
- [ ] Production build, tür denetimi ve gerekli testleri çalıştır; görülen hataları gider.
- [ ] Geliştirme/demo ortamlarını ayır; canlıda kullanılacak ortam değişkeni adlarını ve sorumlu hizmetleri belgeye yaz, sırları yazma.
- [ ] Migration sırası ve sentetik demo verisi yükleme planını doğrula; üretim verisini otomatik sıfırlayan işlem ekleme.
- [ ] Demo girişini, auth yönlendirme URL'lerini ve izinli kullanıcıyı planla; parolayı public README'ye koyma.
- [ ] Dağıtım ve geri dönüş adımlarını docs/DAGITIM.md içinde kaydet; ücret doğuran seçeneğe kullanıcı kararı olmadan geçme.

## Kabul ölçütleri

- [ ] Supabase Auth ve uzak veritabanı ile izinli yönetici akışı çalışıyor. Yetkisiz erişim reddediliyor ve kritik stok kontrolleri geçiyor.
- [ ] Production build gerçekten başarılı.
- [ ] Ortam değişkeni ve migration planı eksiksiz; sır taraması bulguları giderilmiş.
- [ ] Sentetik demo akışı hazır; gerçek işletme/öğrenci verisi yayımlanmıyor.
- [ ] E için teknik kanıt var; danışman imzası ayrı bekliyor.

## Kapsam sınırı

F aşamasını bu sohbette başlatma; başarıda F başlangıç promptunu ver.

## Başlangıç

[E başlangıç promptu](../prompts/asama-E-baslat.txt)

## Kapanış

Gerçek sonucu docs/devir/asama-E.md içine yaz; DURUM.md, ROADMAP.md ve bu aşamanın durum/TODO alanlarını güncelle. Başarıda prompts/asama-F-baslat.txt dosyasının TAM içeriğini kopyalanabilir kod bloğunda ver; sonraki işi kendiliğinden başlatma. Engel varsa aynı aşamaya devam komutu ver. Öğretmen onayını teknik sonuçtan ayrı tut.
