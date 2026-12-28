import type { Metadata } from "next";
import Link from "next/link";
import { PageHeading } from "@/components/layout/page-heading";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { requireAdmin } from "@/lib/auth/access";
import { jobs, navigationGroups } from "@/lib/navigation";

export const metadata: Metadata = { title: "Yardım" };

const words: [string, string][] = [
  ["SKU", "Ürüne sizin verdiğiniz kısa kod, örneğin SM-1001. Tekrar etmez."],
  [
    "Minimum stok",
    "Stok bu sayıya inince ürün “kritik” olur ve panelde uyarı çıkar.",
  ],
  [
    "Tedarik süresi",
    "Sipariş verdikten sonra ürünün elinize ulaşması için geçen gün.",
  ],
  ["Güvenlik süresi", "Gecikme ihtimaline karşı eklediğiniz fazladan gün."],
  ["Açılış stoğu", "Uygulamaya başlarken rafta zaten duran adet."],
  [
    "Düzeltme",
    "Yanlış kaydı veya sayım farkını, silmeden, gerekçesiyle düzeltme.",
  ],
  [
    "ABC sınıfı",
    "A en çok para dönen ürünler, C en az. Dikkatinizi A'ya verin.",
  ],
];
const problems: [string, string][] = [
  [
    "Yanlış adet kaydettim. Nasıl silerim?",
    "Hareketler silinmez. Stok hareketleri sayfasında fazla çıkardıysanız “Düzeltme girişi”, fazla girdiyseniz “Düzeltme çıkışı” yapıp nedenini yazın.",
  ],
  [
    "Yeni ürünüm için neden sipariş önerisi yok?",
    "Öneri son 30 tam günün çıkışına bakar. Ürün 30 gün izlenince görünür; o zamana kadar yalnız minimum stok uyarısı çalışır.",
  ],
  [
    "“Yetersiz stok” diyor ama rafta ürün var.",
    "Kayıt ile raf farklı demektir. Stok sayımı sayfasında gördüğünüz adedi yazın, sonra satışı yeniden kaydedin.",
  ],
  [
    "Ürünü neden silemiyorum?",
    "Geçmiş hareketleri kaybolmasın diye ürün silinmez, “Düzenle” sayfasından arşivlenir.",
  ],
  [
    "Excel'de Türkçe harfler veya sütunlar bozuk görünüyor.",
    "Dosyayı uygulamadan indirdiğiniz CSV olarak açın. Olmazsa Excel'de Veri → Metinden/CSV'den yolunu kullanın.",
  ],
  [
    "“Sonuç doğrulanamadı” yazdı, kaydoldu mu?",
    "Sayfadan ayrılmadan yeniden kaydedin. Aynı işlem ikinci kez eklenmez.",
  ],
];

export default async function HelpPage() {
  await requireAdmin();
  return (
    <div className="page-stack">
      <PageHeading
        title="Yardım"
        description="Yapmak istediğiniz işi seçin; sizi doğru sayfaya götürelim."
      />
      <section aria-labelledby="isler" className="page-stack">
        <h2 id="isler">Ne yapmak istiyorsunuz?</h2>
        <ul className="job-grid">
          {jobs.map((job) => (
            <li key={job.title}>
              <Link href={job.href} prefetch={false} className="card find-item">
                <span className={`tile area-${job.area}`}>
                  <Icon name={job.icon} />
                </span>
                <span className="find-item-text">
                  <strong>{job.title}</strong>
                  <span className="muted">{job.description}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="muted">
          Her sayfadan <kbd>Ctrl</kbd> + <kbd>K</kbd> ile de arayabilirsiniz.
        </p>
      </section>
      <div className="two-columns">
        <Card>
          <div className="section-heading">
            <h2>Sık karşılaşılanlar</h2>
          </div>
          <div className="faq">
            {problems.map(([question, answer]) => (
              <details key={question}>
                <summary>{question}</summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </Card>
        <Card>
          <div className="section-heading">
            <h2>Kelimelerin anlamı</h2>
          </div>
          <dl className="word-list">
            {words.map(([word, meaning]) => (
              <div key={word}>
                <dt>{word}</dt>
                <dd>{meaning}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>
      <Card>
        <div className="section-heading">
          <h2>Menüde ne nerede?</h2>
        </div>
        <ul className="menu-map">
          {navigationGroups.map(({ title, places }) => (
            <li key={title ?? "genel"}>
              <strong>{title ?? "Başlangıç"}</strong>
              <span className="muted">
                {places.map((place) => place.label).join(" · ")}
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
