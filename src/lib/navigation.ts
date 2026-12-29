import type { IconName } from "../components/ui/icon";

/** Each part of the work has one colour, on the menu and on its pages. */
export type Area = "genel" | "stok" | "tedarik" | "rapor" | "sistem";

export type Place = {
  href: string;
  label: string;
  icon: IconName;
  area: Area;
};

export const navigationGroups: { title: string | null; places: Place[] }[] = [
  {
    title: null,
    places: [
      { href: "/", label: "Kontrol paneli", icon: "panel", area: "genel" },
    ],
  },
  {
    title: "Stok",
    places: [
      {
        href: "/hizli-islem",
        label: "Hızlı işlem",
        icon: "scan",
        area: "stok",
      },
      { href: "/urunler", label: "Ürünler", icon: "box", area: "stok" },
      {
        href: "/hareketler",
        label: "Stok hareketleri",
        icon: "arrows",
        area: "stok",
      },
      { href: "/sayim", label: "Stok sayımı", icon: "check", area: "stok" },
    ],
  },
  {
    title: "Sipariş ve fatura",
    places: [
      {
        href: "/siparisler",
        label: "Siparişler",
        icon: "cart",
        area: "tedarik",
      },
      {
        href: "/tedarikciler",
        label: "Tedarikçiler",
        icon: "truck",
        area: "tedarik",
      },
      {
        href: "/faturalar",
        label: "Faturalar",
        icon: "money",
        area: "tedarik",
      },
    ],
  },
  {
    title: "Değerlendirme",
    places: [
      { href: "/analiz", label: "Analiz", icon: "chart", area: "rapor" },
      { href: "/raporlar", label: "Raporlar", icon: "report", area: "rapor" },
    ],
  },
  {
    title: "Sistem",
    places: [
      { href: "/ayarlar", label: "Ayarlar", icon: "settings", area: "sistem" },
      { href: "/yardim", label: "Yardım", icon: "help", area: "sistem" },
    ],
  },
];

/**
 * What a person wants to do, in their own words, and where it is done. The
 * search box and the help page both read this list.
 */
export const jobs: {
  title: string;
  description: string;
  href: string;
  icon: IconName;
  area: Area;
  /** Other words somebody may look for. */
  words: string;
}[] = [
  {
    title: "Satış veya çıkış yap",
    description: "Barkodu okutun ya da ürünü arayın, adedi yazın, kaydedin.",
    href: "/hizli-islem?islem=cikis",
    icon: "scan",
    area: "stok",
    words: "sat satış kasa barkod okut stok düş azalt",
  },
  {
    title: "Gelen malı stoğa gir",
    description: "Siparişsiz gelen ürünleri tek seferde ekleyin.",
    href: "/hizli-islem?islem=giris",
    icon: "download",
    area: "stok",
    words: "giriş mal kabul ekle artır iade",
  },
  {
    title: "Yeni ürün ekle",
    description:
      "Ad, ürün kodu ve kategori yeterli; fiyat ve barkod isteğe bağlı.",
    href: "/urunler/yeni",
    icon: "plus",
    area: "stok",
    words: "ürün aç kaydet yeni kart",
  },
  {
    title: "Excel'den toplu ürün ekle",
    description: "Tablodan kopyalayıp yapıştırın, önizleyin, onaylayın.",
    href: "/urunler/ice-aktar",
    icon: "report",
    area: "stok",
    words: "excel csv içe aktar yükle toplu liste",
  },
  {
    title: "Kategorileri düzenle",
    description: "Ürün gruplarını ekleyin, adlandırın, boş olanı silin.",
    href: "/urunler/kategoriler",
    icon: "box",
    area: "stok",
    words: "grup kategori ekle sil",
  },
  {
    title: "Rafı say, farkı düzelt",
    description: "Saydığınız adedi yazın; farkı uygulama hesaplar.",
    href: "/sayim",
    icon: "check",
    area: "stok",
    words: "sayım envanter fark eksik fazla kayıp",
  },
  {
    title: "Geçmişte ne olduğunu bul",
    description: "Hangi ürün ne zaman, neden değişti?",
    href: "/hareketler#hareket-gecmisi",
    icon: "arrows",
    area: "stok",
    words: "geçmiş kayıt hareket kim ne zaman düzeltme açılış",
  },
  {
    title: "Tedarikçiye sipariş hazırla",
    description: "Önerilen miktarları tek tuşla ekleyin, yazdırın.",
    href: "/siparisler/yeni",
    icon: "cart",
    area: "tedarik",
    words: "sipariş ver satın al öneri",
  },
  {
    title: "Gelen siparişi teslim al",
    description: "Yoldaki siparişi açın, gelen adedi yazın.",
    href: "/siparisler?durum=ordered",
    icon: "truck",
    area: "tedarik",
    words: "teslim al yolda geldi mal kabul irsaliye",
  },
  {
    title: "Fatura ekle",
    description: "Alış veya satış faturası; KDV hesaplanır, stok güncellenir.",
    href: "/faturalar/yeni",
    icon: "money",
    area: "tedarik",
    words: "fatura kes gir kdv alış satış fiş belge",
  },
  {
    title: "Tedarikçi ekle",
    description: "Firma adı, yetkili ve telefon bilgisi.",
    href: "/tedarikciler/yeni",
    icon: "plus",
    area: "tedarik",
    words: "firma toptancı telefon",
  },
  {
    title: "Ne kadar sipariş gerektiğini gör",
    description: "Son 30 günün çıkışına göre öneri ve nedeni.",
    href: "/analiz",
    icon: "chart",
    area: "rapor",
    words: "öneri analiz bitecek kaç gün yeter kritik",
  },
  {
    title: "Stoğun kaç lira ettiğini gör",
    description: "Maliyet, kategori dağılımı, hareketsiz ürünler.",
    href: "/raporlar",
    icon: "report",
    area: "rapor",
    words: "değer para maliyet abc rapor hareketsiz ölü stok",
  },
  {
    title: "Şifremi değiştir",
    description: "Diğer cihazlardaki oturumlar da kapanır.",
    href: "/ayarlar#sifre",
    icon: "settings",
    area: "sistem",
    words: "parola şifre güvenlik oturum",
  },
  {
    title: "Koyu görünüme geç",
    description: "Açık, koyu veya bilgisayarınızın ayarı.",
    href: "/ayarlar#gorunum",
    icon: "settings",
    area: "sistem",
    words: "tema karanlık gece renk görünüm",
  },
];
