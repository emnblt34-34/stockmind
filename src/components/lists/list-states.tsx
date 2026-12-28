import { EmptyState } from "@/components/ui/empty-state";
import type { IconName } from "@/components/ui/icon";

export function ActiveFilters({ active }: { active: string[] }) {
  if (active.length === 0) return null;
  return (
    <div className="active-filters">
      <span className="muted">Etkin filtreler:</span>
      <ul>
        {active.map((text) => (
          <li key={text} className="badge badge-neutral">
            {text}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** An unusable filter never falls back to showing unfiltered rows. */
export function InvalidFilter() {
  return (
    <div className="list-message">
      <p className="notice notice-error" role="alert">
        Filtre uygulanmadı. İşaretli alanı düzeltin veya filtreleri temizleyin.
      </p>
    </div>
  );
}

export function NoResults({ icon }: { icon?: IconName }) {
  return (
    <EmptyState
      icon={icon}
      title="Sonuç bulunamadı"
      description="Bu filtrelere uyan kayıt yok, bu yüzden CSV raporu da yok. Filtreleri değiştirin veya temizleyin."
    />
  );
}

export function ListLoading() {
  return (
    <p className="list-message muted" role="status">
      Liste yükleniyor…
    </p>
  );
}
