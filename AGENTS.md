# StockMind - AI çalışma kuralları

## Ana yapı

Bu ders final projesinde A, B, C, D, E, F ana aşamaları vardır. **Yalnız D aşaması 15 numaralı geliştirme fazı içerir.** A/B/C hazırlıktır; E üretime hazırlık, F canlı yayın/teslimdir. Bunlara faz numarası verme. İlk sürüm tek işletme, tek depo, tek yetkili yönetici ve adet bazlı stoktur.

D'nin her fazı yeni sohbette yürütülür. Kullanıcının verdiği tek işi uygula; sonraki aşama/fazı kendiliğinden başlatma. Kullanıcı D fazlarını aynı derste sırasıyla çalıştırmak istiyor; bitiş süresi garanti edilmez.

## Başlangıçta okunacaklar

Her görevde AGENTS.md ve DURUM.md oku.
- D fazı için roadmap/faz-N.md ve varsa docs/devir/faz-(N-1).md.
- D Faz 1 için A/B/C'nin teknik durumunu ve docs/devir/asama-C.md kaydını doğrula.
- A/B/C/E/F için asamalar/KOD.md ve önceki aşamanın ilgili devir kaydı.
- E için önceki kayıt docs/devir/faz-15.md; F için docs/devir/asama-E.md.

Gerekli ek belge/kod dosyalarını seçerek oku; 15 fazı veya eski sohbetleri birlikte bağlama doldurma. Depoya erişimin yoksa varmış gibi davranma. Kaynak kapak docs/teslim/Final_Proje_Dosyasi_Sablonu.pdf içindedir.

## Uygulama disiplini

Önce hedefi ve kısa planı açıkla. Mevcut kullanıcı değişikliklerini koru. Yetkilendirilmiş kapsamı gereksiz izin soruları olmadan tamamla. Hesap/kimlik/teslim bilgilerini tahmin etme; somut engeli yaz. Temel kararları Türkçe ve anlaşılır biçimde açıkla.

Arayüz, iş kuralları, veri erişimi ve analiz ayrı sorumluluklarda olsun. Gereksiz sınıf hiyerarşisi/mikroservis/paket kurma. Sürümleri sessizce değiştirme. C'de seçilen sürümler D Faz 2 kurulumunda doğrulanır; kilit dosyası gerçek kurulumda üretilir.

## C sürüm ve doğrulama kararları

- Kesin paket sürümleri için docs/TEKNOLOJILER.md ve docs/dogrulama/asama-C-surumler.json esas alınır. Geçici uyumluluk denemesi gerçek uygulama kurulumu veya test sonucu sayılmaz.
- D Faz 2'de etkin Node/npm sürümünü, .nvmrc hedefini ve Vercel Node 24.x kararını karşılaştır. Sistem genelindeki araçları sessizce değiştirme.
- Tek paket yöneticisi npm'dir. Doğrudan paketleri tam sürümle kaydet; gerçek package-lock.json D Faz 2'de oluşur, sonraki kurulumlar npm ci kullanır. --force ve --legacy-peer-deps ile uyumsuzlukları gizleme.
- Lint/biçimlendirme Biome, tip kontrolü TypeScript'tir. Lint, typecheck ve build ayrı doğrulamalardır; başarılı build diğerlerini yapılmış göstermez.
- Saf hesaplar Vitest; tarayıcı akışları Playwright; stok/yetki bütünlüğü gerçek geliştirme veritabanı üzerinde kontrol edilir. Eş zamanlılık ve RLS sonucunu yalnız mock veya aritmetik kontrolünden çıkarma.
- Supabase proje erişimi ve PostgreSQL tam sürümü docs/SUPABASE_HAZIRLIK.md içinde gerçek gözlemle kaydedilir. Örnek proje kimliği, başarılı giriş, migration veya DB sürümü üretme.
- Kalite ilkelerinin faz/test eşleşmesi ROADMAP.md ve docs/TEST_PLANI.md içindedir. İlgili işte gerekli kayıtları oku; tüm faz dosyalarını birlikte bağlama taşıma.

## 1. Güvenlik

- Token, parola, özel anahtar ve gerçek kullanıcı verisini depoya/sohbete yazma.
- Oturum/yetkiyi sunucu ve DB'de denetle; buton gizlemek yeterli değildir.
- RLS, tablo/işlev izinleri ve izinli kullanıcı kontrolünü birlikte ele al; çalışsın diye güvenliği kapatma.
- Bakiye ve hareket tek atomik işlemle değişir; yetersiz stok ve tekrar gönderim engellenir.
- Geçmiş hareket silinmez; düzeltme gerekçeli yeni harekettir. Doğrudan bakiye değiştirme yolu kapalıdır.
- Demo sentetik veridir; öğrenci bilgilerinin paylaşımında teslim yöntemini dikkate al.
- Bu kontroller ilgili fazda yapılır, D Faz 15'e ertelenmez.

## 2. Performans ve hız

Tek uygulama/tek paket yöneticisi; sürüm ve kilit dosyası tutarlılığı; sayfalama ve gerekli indeksler. İhtiyaç olmadan Redis/kuyruk/servis ekleme. Yalnız gerekli bağlamı al ve somut kalan risk yokken aynı doğrulamayı tekrar tekrar çalıştırma.

## 3. Kullanıcı deneyimi

Türkçe alan/hata metni; görünür sonuç; boş/yükleniyor/hata durumları. Miktar, birim, tür, dönem/tarih açık olsun. Çift gönderim davranışını, klavye ve dar ekranı kontrol et; hata yalnız renkle anlatılmasın.

## 4. Ön yüz kalitesi

Onaylanan Stitch ekranları ve docs/tasarim kararlarını uygula. Tipografi, boşluk, tablo, buton ve kartlar ortak bileşenlere dayansın. Süslemeler veriyi ve temel akışı gölgelemesin.

## Gerçek doğrulama ve kayıt

Kabul ölçütlerini gerçekten dene; çalıştırılmayan kontrolü başarılı yazma. Hazırlık aşamalarında belge/bağlantı kontrolü yeterlidir. Stok, erişim ve analizde anlamlı iş kuralı kontrolü gerekir.

D fazı kapanışını docs/devir/faz-N.md içine; diğer aşamaları docs/devir/asama-KOD.md içine yaz. DURUM.md'deki aktif ana aşama ve aktif D fazı alanlarını ayrı güncelle. ROADMAP.md ve ilgili görev dosyasının Teknik durum/TODO alanları aynı gerçek sonucu göstermeli.

Araç/model, değişen dosyalar, gerçek kontroller, sonuçlar ve açık engeller kaydedilir. Öğrenci cevabı, yapılmamış test, sahte tarih/commit veya öğretmen onayı üretilmez. Teknik durum ile danışman değerlendirmesi ayrıdır.

Gerçek değişiklikleri anlaşılır commit ile kaydet; yetkili GitHub erişimi varsa gönder. Kullanıcı ertelediyse veya erişim yoksa gerçek durumu yaz; commit/push gerçekleşmiş gibi gösterme.

## Zorunlu kapanış ve sonraki komut

Yapılanlar, değişen dosyalar, teknik durum, doğrulama, açık konu, Git kaydı ve bir anlama sorusu ver.

Başarılı işler için geçiş:
- A: prompts/asama-B-baslat.txt
- B: prompts/asama-C-baslat.txt
- C: prompts/faz-1-baslat.txt
- D Faz 1-14: prompts/faz-(N+1)-baslat.txt
- D Faz 15: prompts/asama-E-baslat.txt
- E: prompts/asama-F-baslat.txt
- F: Gerçek final teslim özeti ve doğrulanmış bağlantılar; yeni faz yok.

İlgili sonraki prompt dosyasının tam içeriğini kod bloğunda ver ve dur. D'de her sonraki faz yeni sohbette başlar. Sonraki işi mevcut sohbette çalıştırma. Faz 16 üretme. D Faz 15 sonunda tüm proje/final bitti deme.

BLOKE durumunda sonraki işe geçiş komutu yerine aynı aşama/faz için gerçek hata ve gerekli dosyaları içeren devam promptu ver.
