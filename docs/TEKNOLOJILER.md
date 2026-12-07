# Teknolojiler ve sürüm kararı

## Seçilen yaklaşım

Kullanıcı 7 Aralık 2026'da öğretmenin dil/framework zorunluluğu olmadığını bildirdi. Başlangıç tercihi: **Next.js + React + TypeScript + Tailwind CSS + Supabase Auth/PostgreSQL + Vercel**. Tek web uygulaması deposu; bağımsız Express/FastAPI projesi yok.

Bu seçim bir mühendislik önerisidir. Web uygulaması; arayüz, veri modeli ve yetkilendirme öğrenmeyi yine gerektirir. İlk sürümde ORM, Redis, mikroservis, ücretli LLM API ve mobil istemci eklenmez.

## 7 Aralık 2026 itibarıyla araştırılmış adaylar

| Bileşen | Önerilen aile / gözlem | Kesin kullanılan sürüm |
|---|---|---|
| Node.js | 26.x LTS; Vercel desteği resmî duyuruda mevcut [K11] | C aşamasında gerçek yerel sürüm kaydedilecek |
| npm | Seçilen Node ile uyumlu tek paket yöneticisi | C aşamasında kaydedilecek |
| Next.js | 16.x Active LTS; kurulum belgesinde 16.5.0 etiketi görülüyor [K5] | C aşamasında güvenlik/uyumluluk kontrolüyle seçilecek |
| React / react-dom | 19.3.x ailesi; seçilen Next sürümüyle birlikte doğrulanacak [K6] | C aşamasında seçilecek |
| TypeScript | Seçilen Next ile doğrulanmış kararlı sürüm; sürüm numarası tahmin edilmedi [K8] | C aşamasında seçilecek |
| Tailwind CSS | 4.x ailesi; resmî rehber 4.3 etiketli [K7] | C aşamasında seçilecek |
| Supabase JS / SSR yardımcıları | Seçilen auth yaklaşımının gerektirdiği en küçük SDK listesi | C aşamasında seçilecek |
| PostgreSQL | Supabase projesinde gerçekten kullanılan sürüm | Proje erişiminde gözlenip kaydedilecek |
| Test araçları | İş kuralı testleri için Vitest; gerekli uçtan uca kontrol için Playwright adayı | C aşamasında ihtiyaç/uyumluluk ve kesin sürüm doğrulanacak |
| Grafik | Önce sade SVG/CSS ve erişilebilir veri tablosu; ek grafik paketi zorunlu değil | Paket eklenirse C aşaması kararı ve sürüm kaydı gerekir |
| Vercel | Yönetilen dağıtım hizmeti; GitHub kaynaklı dağıtım [K11] | Dağıtım ayarları ve Node ana sürümü kaydedilecek |

Bu tablo kurulum yapıldığı anlamına gelmez. **Kesin sürümler seçilmeden öğretmenin C kriteri tamamlandı sayılamaz.** Hizmet/araç model adları ile uygulamanın paket sürümleri birbirine karıştırılmaz.

## C aşamasının somut çıktısı

Her kullanılacak paket için paket adı, tam sürüm, doğrulanan resmî kaynak, doğrulama tarihi ve seçim gerekçesi yazılacak. Yerel Node/npm sürümleri ve hedef barındırma ana sürümü kaydedilecek. Deneysel/beta sürümler varsayılan seçim olmayacak.

Kurulum D'nin 2. fazında yapıldığında gerçek çözülen sürümler bu tabloyla karşılaştırılacak; package-lock.json depoya eklenecek. Sürüm farkı varsa kayıt güncellenecek, sessizce geçilmeyecek. Kilit dosyası oluşmadan oluşmuş gibi gösterilmeyecek. Üretim servisinin patch güncellemelerini sonsuza kadar sabitleme garantisi verilmeyecek.

## Modül sınırları

- Sayfa ve arayüz bileşenleri: ekranlar, form etiketleri, durum gösterimi.
- Stok modülü: doğrulamalar, normal hareket/düzeltme ayrımı, işlem oluşturma.
- Veri erişimi ve migration: kayıt, sorgu, kısıt, atomik işlem ve yetki.
- Analiz modülü: saf ve örnek verilerle test edilebilir hesaplamalar.

Karmaşıklık gerektirmeyen yerde sınıf üretmek OOP kalitesi sayılmaz. Tek sorumluluk, açık veri tipleri ve sınırları belli modüller esas alınır.
