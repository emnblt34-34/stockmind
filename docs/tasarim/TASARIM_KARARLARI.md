# Faz 1 ortak tasarım kararları

15 Aralık 2026'da kullanıcının sağladığı Stitch dışa aktarımı incelendi. O gün seçilen yön açık zemin, koyu metin, ölçülü yeşil ana eylem (29 Aralık'ta siyaha çevrildi) ve okunabilir veri tablolarıdır. Kaynak [Stitch tasarım sistemi](stitch/DESIGN.md); incelenmiş ekranlar [galeride](index.html), kaynak/değişiklik özetleri [manifestte](stitch/kaynak.json).

Bu belge, kaynak çıktıyla çelişen iş kuralı ve erişilebilirlik ayrıntılarında önceliklidir. Erişim engelinde hazırlanan taslak gerçek ekranlarla karşılaştırılarak güncellendi. Öğretmen veya kullanıcı adına görsel onay verilmedi.

## D sonrası yeni görünüm (28 Aralık 2026)

Kullanıcı sade arayüzün değişmesini, ama insanların neyi nerede yapacağını bilmesini istedi. Aşağıdakiler önceki kararların yerine geçer; gerisi aynen geçerlidir.

- **Menü:** Siyah yan menü, işleri başlıklarla gruplar. Telefonda açılır menü olur.
- **Yön bulma:** Her sayfanın başında ne işe yaradığını söyleyen kısa bir açıklama vardır. Panelde “Hızlı işlemler”, “Bugün yapılacaklar” ve boş kurulumda “İlk adımlar” bulunur. Ctrl+K araması ürün, barkod ve yapılacak işi bulur. Yardım sayfası “Ne yapmak istiyorsunuz?” sorusundan ilgili sayfaya götürür.
- **Renk (29 Aralık 2026):** Kullanıcının isteğiyle arayüz siyah, beyaz ve gridir; yeşil ve diğer renkler kaldırıldı. Tek istisna kırmızıdır: yalnız kritik stok, hata, gecikme ve silme için kullanılır. Anlam hiçbir zaman yalnız renkle verilmez; yanında yazı vardır. Grafikte çıkış siyah, giriş gridir.
- **Koyu tema:** Açık, koyu ve cihaz ayarı seçilebilir. Bütün renkler tek yerde, `globals.css` içindeki `light-dark()` değerlerindedir.
- **Ölçüler:** En az 44 piksel hedef, 4,5 karşıtlık ve 320 piksele kadar taşmasız görünüm korunur.
- **Yazdırma:** Sipariş ve raporlar menüsüz yazdırılır.

## Kapsam ve ortak görünüm

Tek işletme, tek depo, tek izinli yönetici; adet bazlı stok. Temel gezinme Kontrol paneli, Ürünler, Stok hareketleri ve Analiz'dir. Stitch menüsündeki Kategoriler basit ürün/kategori formuna, Raporlar analiz/CSV alanına gider; ek işletme, depo veya muhasebe modülü oluşturmaz.

| Kullanım | Seçilen değer |
|---|---|
| Sayfa / yüzey | `#F6F8FA` / `#FFFFFF` |
| Ana / ikincil metin | `#0F172A` / `#5B6B82` (D14; önceki `#64748B`) |
| Ana eylem | `#047857`, beyaz metin; parlak `#059669` grafik vurgusunda |
| Başarı | `#003825` metin / `#E7F4EA` zemin |
| Hata | `#93000B` metin / `#FFEDEA` zemin; `#DC2626` vurgu |
| Uyarı | `#6E3900` metin / `#FFEDE3` zemin; yazı ve ikonla |
| Bilgi / odak | `#2563EB`; 2 px görünür odak çizgisi, 2 px boşluk |
| Ayırıcı / alan sınırı | Dekoratif `#E2E8F0`; kontrol sınırı `#5B6B82` |
| Yazı | Inter; SKU için Source Code Pro; sayılar `tabular-nums` |
| Başlık / gövde | Ana başlık 28–32 px, bölüm 18–20 px; gövde 14–16 px, ikincil etiket 12–13 px |
| Aralık | 4, 8, 16, 24, 32, 48 px; 8 px ana düzen |
| Köşe | Buton/alan 10 px, kart 12 px, durum etiketi yuvarlak |
| Kontrol alanı | En az 44 px yükseklik; ikon eylemlerinde erişilebilir ad |
| Hareket | Ağır animasyon yok; azaltılmış hareket tercihi gözetilir |

Beyaz/ana buton kontrastı 5,48; ana metin/beyaz 17,85; ikincil metin/beyaz 5,43 (sayfa zemininde 5,10); başarı 11,63; hata 8,26; uyarı 8,22 olarak sayısal hesaplandı. Bu sınırlı kontrol bütün ekranlara erişilebilirlik sertifikası vermez. Uygulamada fontlar ve stiller proje araçlarıyla düzenlenecek; dışa aktarımdaki Tailwind CDN'i üretim bağımlılığı olarak kopyalanmayacak, C paket sürümleri değiştirilmeyecek.

## Bileşen ve içerik kuralları

| Bileşen | Karar |
|---|---|
| Çerçeve | Masaüstünde 256 px sol menü, içerikte 24 px boşluk; mobilde açılır gezinme ve 16 px boşluk |
| Özet kartı | Ölçüt, sayı ve birim birlikte; aktif ürün sayısı ile toplam stok adedi ayrıdır |
| Tablo/kart | Metin sola, adetler sağa; SKU ve tür görünür; dar ekranda önemli alanlar ürün kartına taşınır |
| Liste | Ad/SKU, kategori ve stok durumu; filtre temizleme ve sayfalama dar ekranda da görünür. Uygulamada varsayılan 25 kayıt; dışa aktarımın örnek satır sayısı bu sınırı belirlemez. |
| Form | Kalıcı etiket, yardımcı metin ve alan hatası; yalnız placeholder veya renk kullanılmaz |
| Eylem | Ana/ikincil ayrımı; kaydediliyor sırasında buton kilitli; başarı ve belirsiz sonuçta eski gönderim tekrarlanmaz |
| Sonuç | Kalıcı metin özeti ve yeni stok; yalnız kısa süreli bildirim kullanılmaz |
| Geçmiş | Tür, ürün/SKU, adet, tarih/saat, yönetici ve gerekçe; eski hareketi sil/düzenle yolu yok |

Ürün formunda mevcut stok salt okunur. Açılış stoğu dahil miktar değişikliği ayrı hareketten yapılır. Arşivli ürünün geçmişi korunur; hareket eylemi kapalı ve nedeni görünürdür.

Miktar birimi **adet**, pozitif tamsayıdır. Minimum stok ve tedarik/güvenlik günleri sıfır veya pozitif tamsayıdır. Türler Açılış, Giriş, Normal çıkış, Düzeltme girişi/çıkışıdır; ekrandaki “Stok çıkışı” normal çıkış anlamındadır. Girilen miktar pozitiftir; geçmişteki +/− işareti yalnız yönü gösterir. Düzeltme gerekçesi masaüstünde ve dar ekranda görünür ve zorunludur.

Türkçe sayılar `12.840 adet`, `3,0 adet/gün`; tarih alanları `15.12.2026`, tablolarda `15 Ara 2026, 11:40`, başlıkta `15 Aralık 2026` biçimindedir. Saat dilimi Türkiye saati (Europe/Istanbul). Analiz dönemi açık tarihlerle son 30 tamamlanmış gündür: örnek `15.11.2026–14.12.2026`; başlangıç dahil, 15.12.2026 00:00 hariç. Gün içi hareketler analiz ortalamasına dahil edilmez.

Stok çıkışı satış, stok adedi ürün sayısı veya stok göstergesi kâr olarak adlandırılmaz. Analiz geçmiş normal çıkış ortalamasına dayanır; kesin tahmin veya otomatik satın alma değildir. Kısa geçmişte “Yeterli veri yok”, tam geçmişte sıfır çıkışta “Bu dönemde çıkış yok”; yeterlilik/öneri alanında — gösterilir. Kritik eşik geçmişten bağımsız çalışır ve eşitliği içerir.

## Güvenlik ve işlem akışı

Seçilen ana örnek: Kablosuz Mouse / SM-1001, 20 adet stok, 7 adet normal çıkış. Önizlemede **tahmini** kalan stok 13; sonuç tasarımında önceki/yeni stok ayrılır. Yetersiz stok örneği 5 adet varken 8 adet istektir; “Çıkış kaydedilmedi” metni görünür. Bunlar sentetik tasarım durumlarıdır.

Ağ yanıtı kaybolduğunda “İşlemin sonucu doğrulanamadı” ve geçmişi kontrol etme yönlendirmesi kullanılır; stok değişmediği iddia edilmez. Aynı istek tekrarında aynı işlem kimliği korunmalı; farklı içerik aynı kimlikle kabul edilmemeli. Bu kural yalnız buton kilidiyle sağlanmış sayılmaz.

Giriş yoksa giriş ekranı, izinsiz oturumda erişim reddi gösterilir; korunan stok verisi görünmez. Oturum süresi dolduğunda bekleyen işlem yeniden girişten sonra kendiliğinden gönderilmez. Yetki, RLS, atomiklik ve tekrar gönderim ilgili uygulama fazlarında gerçek sunucu/DB üzerinde doğrulanacak.

## İnceleme düzeltmeleri ve sınır

HTML kopyalarında Demo Yönetici ve example.invalid adresi kullanıldı; demo/kayıt yapılmaz ibaresi eklendi. Tedarik günü min=1 değeri 0'a, hata örneği −1'e düzeltildi. Mobil forma eksik hareket türleri/gerekçe, ürün listesine sayfalama/filtre temizleme, analize filtre/dönem açıklaması eklendi. Sıfır çıkışta yanıltıcı 0 sipariş önerisi kaldırıldı. “Form sıfırlamak çift gönderimi önler” metni çıkarıldı; belirsiz sonuç eklendi. Ana eylem hover rengi koyu yeşile alındı, odak ve kontrol sınırları belirginleştirildi.

Masaüstü/dar ekran görsel karşılaştırması yapıldı. Tab ile görünür odak, mobil menüde Escape ile kapanma ve odağın açan düğmeye dönüşü denendi. Ekran okuyucu, tüm klavye yolları ve tüm tarayıcılar denenmedi. Tasarım dosyalarının örnek durum düğmeleri gerçek ürün arayüzünün parçası değildir.
