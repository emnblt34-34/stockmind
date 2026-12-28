import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Icon, type IconName } from "@/components/ui/icon";
import { listHref } from "@/lib/lists/params";
import type { Area } from "@/lib/navigation";
import type { Tasks } from "@/lib/overview/data";

type Task = {
  href: string;
  icon: IconName;
  area: Area | "acil";
  title: string;
  description: string;
};

function openTasks(tasks: Tasks): Task[] {
  const list: (Task | false)[] = [
    tasks.late > 0 && {
      href: listHref("/siparisler", { durum: "ordered" }),
      icon: "truck",
      area: "acil",
      title: `${tasks.late} sipariş gecikti`,
      description: "Tedarikçiyi arayın veya geldiyse teslim alın.",
    },
    tasks.critical > 0 && {
      href: "/siparisler/yeni",
      icon: "cart",
      area: "acil",
      title: `${tasks.critical} ürün kritik stokta`,
      description: "Bitmeden sipariş hazırlayın.",
    },
    tasks.drafts > 0 && {
      href: listHref("/siparisler", { durum: "draft" }),
      icon: "report",
      area: "tedarik",
      title: `${tasks.drafts} taslak sipariş bekliyor`,
      description: "Tamamlayıp tedarikçiye iletin.",
    },
    tasks.open - tasks.late > 0 && {
      href: listHref("/siparisler", { durum: "ordered" }),
      icon: "truck",
      area: "tedarik",
      title: `${tasks.open - tasks.late} sipariş yolda`,
      description: "Gelince sipariş sayfasından teslim alın.",
    },
    tasks.untouched > 0 && {
      href: "/sayim",
      icon: "check",
      area: "stok",
      title: `${tasks.untouched} ürünün stoğu hiç girilmedi`,
      description: "Raftaki adedi sayıp yazın.",
    },
  ];
  return list.filter((task) => task !== false);
}

/** What waits for the user, most urgent first; each row leads to its page. */
export function Today({ tasks }: { tasks: Tasks }) {
  const list = openTasks(tasks);
  return (
    <Card>
      <div className="section-heading">
        <h2>Bugün ne yapmalısınız?</h2>
      </div>
      {list.length === 0 ? (
        <p className="list-message">
          Bekleyen iş yok. Stoklarınız minimumun üstünde, geciken sipariş yok.
        </p>
      ) : (
        <ul className="task-list">
          {list.map((task) => (
            <li key={task.title}>
              <Link href={task.href} prefetch={false} className="find-item">
                <span className={`tile area-${task.area}`}>
                  <Icon name={task.icon} />
                </span>
                <span className="find-item-text">
                  <strong>{task.title}</strong>
                  <span className="muted">{task.description}</span>
                </span>
                <span className="task-arrow" aria-hidden="true">
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/** Shown until the first stock was entered. */
export function FirstSteps({ tasks }: { tasks: Tasks }) {
  const steps = [
    {
      done: tasks.categories > 0,
      href: "/urunler/kategoriler",
      title: "Bir kategori ekleyin",
      description: "Örnek: Kablolar, Aksesuarlar.",
    },
    {
      done: tasks.products > 0,
      href: "/urunler/yeni",
      title: "İlk ürününüzü ekleyin",
      description: "Ya da Excel listenizi topluca aktarın.",
    },
    {
      done: tasks.movements > 0,
      href: "/hareketler",
      title: "Raftaki stoğu girin",
      description: "Hareket türü olarak “Açılış stoğu” seçin.",
    },
  ];
  const next = steps.findIndex((step) => !step.done);
  return (
    <Card>
      <div className="section-heading">
        <h2>Başlayalım: 3 adım</h2>
        <p className="muted basis-full">
          Bunlar bitince panel kendiliğinden dolmaya başlar.
        </p>
      </div>
      <ol className="task-list">
        {steps.map((step, index) => (
          <li key={step.href}>
            <Link
              href={step.href}
              className="find-item"
              aria-current={index === next ? "step" : undefined}
            >
              <span
                className={`tile area-${step.done ? "stok" : index === next ? "genel" : "sistem"}`}
              >
                {step.done ? (
                  <Icon name="check" />
                ) : (
                  <span className="icon">{index + 1}</span>
                )}
              </span>
              <span className="find-item-text">
                <strong>
                  {step.title}
                  {step.done && " (tamam)"}
                </strong>
                <span className="muted">{step.description}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </Card>
  );
}
