import Link from "next/link";
import { Suspense } from "react";
import { FilterForm } from "@/components/lists/filter-form";
import { ListHeading } from "@/components/lists/list-heading";
import {
  ActiveFilters,
  InvalidFilter,
  ListLoading,
  NoResults,
} from "@/components/lists/list-states";
import { Pagination } from "@/components/lists/pagination";
import { MovementBadge } from "@/components/movements/movement-badge";
import { ReportDownload } from "@/components/reports/report-download";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { requireAdmin } from "@/lib/auth/access";
import {
  listHref,
  parsePage,
  type RawParams,
  readParam,
} from "@/lib/lists/params";
import { listMovements, type MovementProduct } from "@/lib/movements/data";
import {
  type MovementFilter,
  type MovementFilterKey,
  parseMovementFilter,
} from "@/lib/movements/filter";
import {
  adet,
  movementSigns,
  movementTypes,
  signedAdet,
} from "@/lib/movements/input";
import { isUuid } from "@/lib/products/input";

const PATH = "/hareketler";
const HASH = "#hareket-gecmisi";

const timeZone = "Europe/Istanbul";
const day = new Intl.DateTimeFormat("tr-TR", {
  timeZone,
  day: "numeric",
  month: "short",
  year: "numeric",
});
const clock = new Intl.DateTimeFormat("tr-TR", {
  timeZone,
  hour: "2-digit",
  minute: "2-digit",
});

/** Read only on purpose: a wrong entry is corrected by a new movement. */
export function MovementHistory({
  raw,
  products,
}: {
  raw: RawParams;
  products: MovementProduct[];
}) {
  const { filter, values, errors, active } = parseMovementFilter(raw, products);
  const page = parsePage(raw);
  const newest = readParam(raw, "sonKayit");
  const newestId = isUuid(newest) ? newest : null;
  const list = JSON.stringify([values, page, newestId]);
  const options = (archived: boolean) =>
    products
      .filter((product) => product.archived === archived)
      .map((product) => (
        <option key={product.id} value={product.id}>
          {product.name} ({product.sku})
        </option>
      ));
  const archived = options(true);
  return (
    <Card>
      <div className="section-heading">
        <ListHeading id="hareket-gecmisi" list={list}>
          Hareket geçmişi
        </ListHeading>
        <p className="muted basis-full">
          Kayıtlar değiştirilemez ve silinemez. Yanlış bir kaydı, gerekçesini
          yazarak yeni bir düzeltme hareketiyle giderin.
        </p>
      </div>
      <FilterForm
        label="Hareketleri filtrele"
        path={PATH}
        hash={HASH}
        values={values}
      >
        <Field id="filtre-urun" label="Ürüne göre" error={errors.gecmisUrun}>
          {(control) => (
            <select
              {...control}
              name="gecmisUrun"
              defaultValue={filter.productId ?? ""}
            >
              <option value="">Tüm ürünler</option>
              {options(false)}
              {archived.length > 0 && (
                <optgroup label="Arşivdekiler">{archived}</optgroup>
              )}
            </select>
          )}
        </Field>
        <Field id="filtre-tur" label="Türe göre" error={errors.tur}>
          {(control) => (
            <select {...control} name="tur" defaultValue={filter.type ?? ""}>
              <option value="">Tüm türler</option>
              {Object.entries(movementTypes).map(([value, text]) => (
                <option key={value} value={value}>
                  {text}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field id="filtre-ilk" label="İlk gün" error={errors.ilk}>
          {(control) => (
            <input
              {...control}
              type="date"
              name="ilk"
              defaultValue={values.ilk}
            />
          )}
        </Field>
        <Field
          id="filtre-son"
          label="Son gün"
          help="Son gün de listeye girer. Günler Türkiye saatine göredir."
          error={errors.son}
        >
          {(control) => (
            <input
              {...control}
              type="date"
              name="son"
              defaultValue={values.son}
            />
          )}
        </Field>
      </FilterForm>
      {Object.keys(errors).length > 0 ? (
        <InvalidFilter />
      ) : (
        <Suspense key={list} fallback={<ListLoading />}>
          <MovementResults
            filter={filter}
            values={values}
            active={active}
            page={page}
            newestId={newestId}
          />
        </Suspense>
      )}
    </Card>
  );
}

async function MovementResults({
  filter,
  values,
  active,
  page,
  newestId,
}: {
  filter: MovementFilter;
  values: Record<MovementFilterKey, string>;
  active: string[];
  page: number;
  newestId: string | null;
}) {
  const { token } = await requireAdmin();
  const result = await listMovements(token, filter, page, newestId);
  const { movements, total, newer } = result;
  if (total === 0 && newer === 0 && active.length === 0)
    return (
      <EmptyState
        icon="arrows"
        title="Henüz hareket yok"
        description="Kaydettiğiniz ilk stok hareketi burada görünür."
      />
    );
  return (
    <>
      <div className="list-summary">
        <ActiveFilters active={active} />
        <p className="muted">
          {active.length > 0 && "Filtreye uyan: "}
          <span>{total.toLocaleString("tr-TR")} hareket</span>
        </p>
        {newer > 0 && (
          <p className="notice notice-success">
            Bu liste açıldıktan sonra {newer.toLocaleString("tr-TR")} yeni
            hareket kaydedildi.{" "}
            <Link
              href={listHref(PATH, values, HASH)}
              prefetch={false}
              className="notice-link"
            >
              Güncel listeyi göster
            </Link>
          </p>
        )}
        <ReportDownload
          report="hareketler"
          values={values}
          total={total + newer}
          unit="hareket"
        />
      </div>
      {total === 0 ? (
        <NoResults icon="arrows" />
      ) : (
        <>
          <table className="data-table" aria-labelledby="hareket-gecmisi">
            <thead>
              <tr>
                <th scope="col">Tarih ve saat</th>
                <th scope="col">Ürün</th>
                <th scope="col">Hareket türü</th>
                <th scope="col" className="number">
                  Miktar ve stok
                </th>
                <th scope="col">Açıklama</th>
                <th scope="col">İşlemi yapan</th>
              </tr>
            </thead>
            <tbody>
              {movements.map((item) => {
                const sign = movementSigns[item.type];
                const before = item.stockAfter - sign * item.quantity;
                return (
                  <tr key={item.id}>
                    <td data-label="Tarih ve saat">
                      <time dateTime={item.occurredAt.toISOString()}>
                        <span className="whitespace-nowrap">
                          {day.format(item.occurredAt)}
                        </span>{" "}
                        {clock.format(item.occurredAt)}
                      </time>
                    </td>
                    <th scope="row" className="min-w-28">
                      {item.productName}{" "}
                      <span className="sku muted block">{item.sku}</span>
                    </th>
                    <td data-label="Hareket türü">
                      <MovementBadge type={item.type} />
                    </td>
                    <td data-label="Miktar ve stok" className="number">
                      <div>
                        <span className={sign > 0 ? "stock-in" : "stock-out"}>
                          {signedAdet(item.type, item.quantity)}
                        </span>{" "}
                        <span className="muted block">
                          {before.toLocaleString("tr-TR")} →{" "}
                          {adet(item.stockAfter)}
                        </span>
                      </div>
                    </td>
                    <td data-label="Açıklama">{item.reason ?? "—"}</td>
                    <td data-label="İşlemi yapan">
                      {item.actor ?? "Bilinmiyor"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <Pagination
            label="Hareket sayfaları"
            unit="hareket"
            page={result.page}
            pages={result.pages}
            total={total}
            href={(sayfa) =>
              listHref(
                PATH,
                { ...values, sayfa, sonKayit: result.newestId },
                HASH,
              )
            }
          />
        </>
      )}
    </>
  );
}
