# C - Yol haritası, sürümler ve AI kuralları

- Numaralı geliştirme fazı: Hayır
- Teknik durum: PLANLANDI
- Danışman değerlendirmesi: INCELENMEDI

## Hedef

Yalnız D'de yürütülecek 15 fazı, kesin teknoloji sürümlerini ve AI kurallarını hazırlamak.

## Ön koşul ve okunacaklar

DURUM.md ve docs/devir/asama-B.md içindeki B sonucunu kontrol et.

- ROADMAP.md
- docs/TEKNOLOJILER.md
- docs/KALITE_ILKELERI.md

## Yapılacaklar

- [ ] D'ye ait 15 ayrı faz dosyasının ve 15 başlangıç promptunun varlığını ve sırasını denetle.
- [ ] Node.js, Next.js, React, TypeScript, Tailwind ve kullanılacak test/SDK araçlarının uyumlu kararlı tam sürümlerini resmî kaynaklardan doğrula; aday tabloyu kesin karar tablosuna çevir.
- [ ] Gerçekte kurulu Node/npm sürümlerini kaydet. Desteklenen Node ana sürümünü yerel ve hedef dağıtım ortamında eşleştir.
- [ ] Supabase geliştirme projesi ve yetkili hesap erişimini hazırla; kullanılan PostgreSQL sürümünü gerçekte gözleyerek kaydet. Bu adımda iş tabloları henüz uygulanmayacak.
- [ ] Güvenlik, performans, UX ve ön yüz kalitesi kurallarını AGENTS.md ile tutarlı hale getir.
- [ ] Bağımlılık kilit dosyasının D'nin 2. fazındaki kurulumda üretileceğini açıkça kaydet; henüz yoksa üretilmiş gibi gösterme.

## Kabul ölçütleri

- [ ] Kesin sürüm tablosu ve doğrulama tarihi dolu; sürüm seçimi bekleyen bileşen C için açık engel olarak listeli.
- [ ] Her faz TODO, kabul ölçütü ve ayrı sohbet başlangıç komutu içeriyor.
- [ ] Dört kalite ilkesi hem yol haritasında hem AI kurallarında bulunuyor.
- [ ] GitHub belgeleri güncel; C danışman onayı ayrıca bekliyor.

## Kapsam sınırı

Tüm fazları aynı sohbette çalıştırma; uygulama işlevlerini bu aşamada geliştirme.

## Başlangıç

[C başlangıç promptu](../prompts/asama-C-baslat.txt)

## Kapanış

Gerçek sonucu docs/devir/asama-C.md içine yaz; DURUM.md, ROADMAP.md ve bu aşamanın durum/TODO alanlarını güncelle. Başarıda prompts/faz-1-baslat.txt dosyasının TAM içeriğini kopyalanabilir kod bloğunda ver; sonraki işi kendiliğinden başlatma. Engel varsa aynı aşamaya devam komutu ver. Öğretmen onayını teknik sonuçtan ayrı tut.
