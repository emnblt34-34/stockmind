# Faz 10 - Arama, filtreleme ve sayfalama

- Resmî değerlendirme: D
- Teknik durum: PLANLANDI
- Danışman değerlendirmesi: INCELENMEDI

## Hedef

Ürün ve hareketleri hızlı, tutarlı biçimde bulunabilir hale getirmek.

## Ön koşul ve okunacaklar

Önceki çalışma noktasını docs/devir/faz-9.md dosyasından doğrula. Önceki faz teknik olarak tamamlanmadıysa yeni fazı başlatma.

AGENTS.md ve DURUM.md yanında yalnız gerekli belgeler:

- docs/IS_KURALLARI.md
- docs/TEST_PLANI.md

## Yapılacaklar

- [ ] Ürün adı/SKU araması, kategori ve kritik stok filtresi ekle.
- [ ] Hareketlere ürün, tür ve tarih aralığı filtresi ile sayfalama ekle.
- [ ] Europe/Istanbul iş günü ve başlangıç dahil/bitiş hariç aralık kuralını uygula.
- [ ] Kararlı sıralama ve gerekli indeksleri kullan; tüm veriyi tarayıcıya indirerek filtreleme yapma.
- [ ] Aktif filtreleri, temizleme işlemini, sonuç sayısını ve boş/hata durumlarını göster.

## Kabul ölçütleri

- [ ] Arama/filtre sonuçları örnek veriyle uyuşuyor.
- [ ] Sayfalama satır atlamıyor/çoğaltmıyor.
- [ ] Tarih sınırları ve boş/geçersiz aralık doğru.

## Dört kalite odağı

- Güvenlik: Filtreli sonuçlar aynı erişim kurallarına tabi.
- Performans ve hız: Sayfalama ve gerekli indeks kullanılıyor.
- Kullanıcı deneyimi: Aktif filtreler ve temizleme açık.
- Ön yüz kalitesi: Yoğun tablolar dar ekranda kullanılabiliyor.

## Kapsam sınırı

CSV dışa aktarımı D'nin 13. fazında yapılacak.

## Öğrenme kontrolü

Sayfalama ve kararlı sıralama neden birlikte önemlidir?

## Bu fazı yeni sohbette başlat

[Başlangıç promptu](../prompts/faz-10-baslat.txt)

## Kapanış ve devir

docs/devir/faz-10.md, DURUM.md, ROADMAP.md ve bu dosyanın Teknik durum/TODO alanlarını gerçek sonuçla güncelle. Başarıda prompts/faz-11-baslat.txt dosyasının TAM içeriğini yeni sohbet için kod bloğunda ver ve dur. Öğretmen onayı ayrıca kaydedilir. Engel varsa aynı fazın devam promptu verilir.
