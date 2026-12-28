# Faz 8 - Stok çıkışı ve eş zamanlılık

- Resmî değerlendirme: D
- Teknik durum: TAMAMLANDI — gerçek yerel kapsam ([devir](../docs/devir/faz-8.md))
- Danışman değerlendirmesi: INCELENMEDI

## Hedef

Mevcut atomik stok işlem temelini güvenli çıkış işlemleriyle genişletmek.

## Ön koşul ve okunacaklar

Önceki çalışma noktasını docs/devir/faz-7.md dosyasından doğrula. Önceki faz teknik olarak tamamlanmadıysa yeni fazı başlatma.

AGENTS.md ve DURUM.md yanında yalnız gerekli belgeler:

- docs/IS_KURALLARI.md
- docs/TEST_PLANI.md

## Yapılacaklar

- [x] D'nin 7. fazındaki atomik işlem modülünü normal çıkış için genişlet; ikinci bir bakiye yöntemi oluşturma.
- [x] Miktar/yeterli stok kontrolü, hareket kaydı ve bakiye düşüşünü aynı DB işlemi içinde yap.
- [x] Eş zamanlı çıkışlarda uygun kilit veya atomik koşullu güncellemeyle negatif stok oluşmasını engelle.
- [x] Tekrar istek ve aynı işlem kimliği/farklı içerik kurallarını çıkış için de uygula.
- [x] Yetki, arşivli ürün, geçersiz miktar ve doğrudan bakiye değiştirme yollarını kontrol et.
- [x] Formda işlem türünü ve sonuç bakiyesini açık göster.

## Kabul ölçütleri

- [x] 0 + 20 giriş - 7 çıkış = 13 stok ve iki hareket.
- [x] Stok 5 iken 8 çıkış reddedilir; bakiye ve geçmiş değişmez.
- [x] Stok 5 iken eş zamanlı iki adet 4 çıkıştan yalnız biri başarılı olur; sonuç 1 olur.
- [x] Eş zamanlılık iki ayrı gerçek DB isteğiyle doğrulanıyor; seri/mocked çağrı bu kanıtın yerine geçmiyor.
- [x] Aynı işlem kimliği iki kez gönderildiğinde stok bir kez değişir.
- [x] Aynı kimlik farklı içerikle gönderildiğinde ikinci işlem reddedilir ve ilk işlem sonucu korunur (T09).
- [x] 0/negatif/ondalıklı miktar ve arşivli ürüne hareket reddedilir.

## Dört kalite odağı

- Güvenlik: İstemciye güvenmeden atomik ve yetkili işlem.
- Performans ve hız: Bakiye güncellemesi kısa işlem içinde.
- Kullanıcı deneyimi: İşlem türü ve yeni stok sonucu açık.
- Ön yüz kalitesi: Giriş/çıkış işlemleri metin ve renk birlikte kullanılarak ayrışıyor.

## Kapsam sınırı

Kritik stok kontrolü başarısızsa sonraki faza geçme; düzeltme ekranını bu faza ekleme.

## Öğrenme kontrolü

Tek yöneticinin iki açık oturumu aynı son ürünü aynı anda çıkarmaya çalışırsa ne olur?

## Bu fazı yeni sohbette başlat

[Başlangıç promptu](../prompts/faz-8-baslat.txt)

## Kapanış ve devir

docs/devir/faz-8.md, DURUM.md, ROADMAP.md ve bu dosyanın Teknik durum/TODO alanlarını gerçek sonuçla güncelle. Başarıda prompts/faz-9-baslat.txt dosyasının TAM içeriğini yeni sohbet için kod bloğunda ver ve dur. Öğretmen onayı ayrıca kaydedilir. Engel varsa aynı fazın devam promptu verilir.
