# Faz 3 - Veritabanı modeli ve migration

- Resmî değerlendirme: D
- Teknik durum: TAMAMLANDI — gerçek yerel PostgreSQL 17.12 üzerinde.
- Danışman değerlendirmesi: INCELENMEDI

## Hedef ve güncel ortam kararı

Ürün, kategori ve stok hareketleri için tekrar kurulabilen veri yapısını oluşturmak.

18 Aralık 2026'da kullanıcı önce uygulamanın yerelde çalışmasını, sunucu/bulut işinin daha sonra yapılmasını istedi. Bu nedenle Faz 3 kabulü gerçek **yerel PostgreSQL** üzerinde yürütüldü. Önceki bulut giriş engeli yerel geliştirmeye ön koşul olmaktan çıkarıldı. Supabase Auth/HTTP veya bulut projesi doğrulanmış sayılmaz.

## Ön koşul ve okunacaklar

AGENTS.md, DURUM.md ve docs/devir/faz-2.md okundu; Faz 2 teknik olarak TAMAMLANDI. Gerekli ek belgeler: docs/IS_KURALLARI.md, docs/TEST_PLANI.md, docs/LOCAL_GELISTIRME.md ve docs/VERITABANI_MODELI.md. Önceki bulut kanıtı docs/SUPABASE_HAZIRLIK.md içinde korunur.

## Yapılacaklar

- [x] Ürün, kategori, stok hareketi ve izinli kullanıcı ilişkilerini tanımla.
- [x] SKU benzersizliği, pozitif/tam hareket miktarı, negatif olmayan bakiye ve FK kısıtlarını kur.
- [x] İzleme başlangıcı, arşiv, işlem kimliği ve zaman alanlarını iş kurallarıyla eşleştir.
- [x] Migration ve indeksleri temiz yerel geliştirme DB'sine uygula; geçmişi SHA-256 ile kaydet.
- [x] Yerel hedefi, PostgreSQL 17.12 / 170012 sürümünü, ICU tr-TR locale'i ve gerçek izinleri doğrula.
- [x] RLS ve tablo/işlev REVOKE uygula; kullanıcı erişim politikalarını D4'e bırak.
- [x] Yalnız geri alınan sentetik fixture kullan; bakiyeyi hareketiyle aynı test transaction'ında tut.
- [x] Yeniden başlatma, migration tekrar çağrısı ve fixture/izin rollback'ini doğrula.

## Kabul ölçütleri

- [x] Migration temiz yerel geliştirme veritabanına uygulanıyor.
- [x] İlişkiler ve temel kısıtlar hatalı veriyi reddediyor — 270 gerçek SQL assertion geçti.
- [x] Anonim/yetkisiz DB rolleri stok verisine erişemiyor; parolasız TCP isteği de reddedildi, yerel bağlantı doğrulandı.

## Gerçek sonuç ve sonraya bırakılanlar

Yerel uygulama http://127.0.0.1:3000; DB 127.0.0.1:54329/stockmind_dev. [Çalıştırma](../docs/LOCAL_GELISTIRME.md), [devir](../docs/devir/faz-3.md), [kanıt](../docs/dogrulama/faz-3/sonuclar.json). Dört sayfa için 16 ekran/boyut ve gezinme/klavye kontrolleri tekrar geçti; arayüz hâlâ işlevler eklenmeden önceki önizlemedir.

Yerel auth.users yalnız FK/test sözleşmesidir; gerçek Supabase Auth/JWT/PostgREST değildir. Giriş/oturum D4'te, ürün/stok akışları ilgili sonraki fazlarda uygulanacak. Kullanıcının kararıyla uzak proje adı/bölgesi/güncel sürümü, uzak izin/migration geçmişi ve anonim HTTP kontrolü buluta geçişte ayrıca yapılacak. Bunlar tamamlandı işaretlenmedi. Bulut veya kullanıcı verisi sıfırlanmadı.

## Dört kalite odağı

- Güvenlik: SCRAM, yalnız loopback, kullanıcıya özel korunan yönetim parolası; gerçek DB rol/grant/RLS kontrolleri.
- Performans: tek uygulama; gerekli indeksler, ek npm paketi/ORM/Docker/Windows servisi yok.
- Kullanıcı deneyimi: mevcut Türkçe iskelet ve gerçek yerel açılış korundu; boş durumlar gerçek kapsamı gösterir.
- Ön yüz: Stitch bileşenleri değişmedi; 1440/768/390/320 px kontrolleri geçti.

## Kapsam sınırı

Giriş ekranı veya stok işlevleri geliştirilmedi. D Faz 4 bu sohbette başlatılmadı.

## Öğrenme kontrolü

Yerel PostgreSQL'de geçen bir test neden buluttaki aynı kontrolün de geçtiği anlamına gelmez?

## Kapanış ve devir

DURUM.md, ROADMAP.md ve docs/devir/faz-3.md aynı yerel başarıyı kaydeder. Danışman değerlendirmesi ve öğrenci cevabı bekleniyor. Sonraki iş yalnız yeni sohbette [Faz 4 başlangıç promptu](../prompts/faz-4-baslat.txt) ile yürütülür.
