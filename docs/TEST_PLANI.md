# Anlamlı doğrulama planı

**Durum:** Yalnız plan. Aşağıdaki kontroller henüz çalıştırılmadı. Sonuçlar ilgili fazın devir kaydına gerçek gözlemle yazılacak.

| Kimlik | Senaryo | Beklenen sonuç | Aşama / D fazı |
|---|---|---|---|
| T01 | Yönetici giriş ve çıkışı | Girişte erişim var, çıkışta korunan işlem yok | D4 |
| T02 | Anonim veya izinsiz oturumla doğrudan veri isteği | Okuma/yazma reddedilir | D4 |
| T03 | Aynı SKU, farklı boşluk/harf biçimi | Seçilen normalleştirmeye göre tekrar engellenir | D6 |
| T04 | Boş ad, negatif eşik, geçersiz miktar | Sunucuda ve gerekiyorsa DB kısıtında reddedilir | D6-D9 |
| T05 | Stok 0; giriş 20; çıkış 7 | Stok 13; iki doğru hareket kaydı | D8 |
| T06 | Stok 5; çıkış 8 | İşlem reddi; stok 5; yeni çıkış kaydı yok | D8 |
| T07 | Stok 5; eş zamanlı iki adet 4 çıkış | Yalnız biri başarılı; stok 1 | D8 |
| T08 | Aynı işlem kimliği ve aynı istek iki kez | Tek hareket; tek stok değişikliği | D7-D9 |
| T09 | Aynı işlem kimliği, farklı içerik | Çakışma reddi; ikinci değişiklik yok | D7-D9 |
| T10 | 0/negatif/ondalıklı miktar veya arşivli ürün | İşlem reddi | D7-D9 |
| T11 | İstemciden bakiyeyi doğrudan değiştirme denemesi | Hareket süreci atlanamaz | D7-D9 |
| T12 | Filtre, tarih sınırı ve sayfalama | Sonuç/sayı/sıra tutarlı | D10 |
| T13 | CSV Türkçe, virgül, tırnak, formül başlangıcı | Güvenli ve doğru hücreler | D13 |
| T14 | Panel için elle hesaplanabilir veri | Kart ve grafikte aynı sonuç | D11 |
| T15 | Stok eşikle aynı | Kritik stok gösterilir | D11-D12 |
| T16 | 30 günde 90 çıkış; stok15; tedarik7; güvenlik3 | 3/gün, 5 gün, 15 adet öneri | D12 |
| T17 | 30 günden kısa geçmiş | Yeterli veri yok; kritik eşik çalışır | D12 |
| T18 | Tam geçmiş, sıfır normal çıkış | Çıkış yok; sıfıra bölme/sonsuz değer yok | D12 |
| T19 | Açılış/sayım düzeltmesi | Tüketim ortalamasına dahil edilmez | D12 |
| T20 | Giriş -> ürün -> hareket -> panel -> CSV | Temel uçtan uca akış çalışır | D15, F |
| T21 | Klavye, dar ekran, boş/yükleniyor/hata | Temel işlevler kullanılabilir | D14-D15 |
| T22 | Production build ve gerekli env/migration | Gerçek build başarılı, eksik ayar yok | E |
| T23 | Canlı HTTPS, auth, veri ve rapor | Gerçek demo üzerinde temel kontroller başarılı | F |

D4 gibi ifadeler D aşamasının ilgili fazını gösterir. E ve F numaralı faz değildir.

Kritik iş kuralları otomatik testle desteklenir. Görsel/etkileşim kontrolleri gerçek ekran incelemesiyle yapılır. Doküman düzenlemeleri için anlamsız uygulama testleri yazılmaz.

Demo verisinde bir kaç ürün ve elle hesaplanabilir küçük hareket seti kullanılır. Analiz için 30 günlük sentetik geçmiş varsa sentetik olduğu açıkça belirtilir. Güvenlik ve stok kontrolleri geçmiyorsa faz tamamlandı sayılmaz.
