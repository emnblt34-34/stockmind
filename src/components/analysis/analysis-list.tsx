import { Suspense } from "react";
import { AnalysisTable } from "@/components/analysis/analysis-table";
import { FilterForm } from "@/components/lists/filter-form";
import { ListHeading } from "@/components/lists/list-heading";
import {
  ActiveFilters,
  InvalidFilter,
  ListLoading,
  NoResults,
} from "@/components/lists/list-states";
import { Pagination } from "@/components/lists/pagination";
import { ProductSearchFields } from "@/components/products/product-search-fields";
import { ReportDownload } from "@/components/reports/report-download";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { readAnalysis } from "@/lib/analysis/data";
import {
  type AnalysisFilter,
  type AnalysisFilterKey,
  parseAnalysisFilter,
} from "@/lib/analysis/filter";
import {
  type AnalyzedProduct,
  addDays,
  hasOutcome,
  type Outcome,
  outcomes,
  selectAnalysis,
  WINDOW_DAYS,
} from "@/lib/analysis/suggestion";
import { requireAdmin } from "@/lib/auth/access";
import {
  formatDay,
  listHref,
  pageOf,
  parsePage,
  type RawParams,
} from "@/lib/lists/params";
import type { CategoryOption } from "@/lib/products/data";

const PATH = "/analiz";
const HASH = "#stok-onerileri";

export function AnalysisList({
  raw,
  categories,
}: {
  raw: RawParams;
  categories: CategoryOption[];
}) {
  const { filter, values, errors, active } = parseAnalysisFilter(
    raw,
    categories,
  );
  const page = parsePage(raw);
  const list = JSON.stringify([values, page]);
  return (
    <Card>
      <div className="section-heading">
        <ListHeading id="stok-onerileri" list={list}>
          Stok önerileri
        </ListHeading>
        <p className="muted basis-full">
          Hesap, son {WINDOW_DAYS} tamamlanmış günün stok çıkışına dayanır.
          Tüketimin aynı kalacağını varsayar; kesin tahmin değildir ve sipariş
          vermez.
        </p>
        <Method />
      </div>
      {categories.length > 0 && (
        <FilterForm
          label="Analizi filtrele"
          path={PATH}
          hash={HASH}
          values={values}
        >
          <ProductSearchFields
            search={values.ara}
            categoryId={filter.categoryId}
            errors={errors}
            categories={categories}
          />
          <Field id="filtre-sonuc" label="Analiz sonucu" error={errors.sonuc}>
            {(control) => (
              <select
                {...control}
                name="sonuc"
                defaultValue={filter.outcome ?? ""}
              >
                <option value="">Tüm sonuçlar</option>
                {Object.entries(outcomes).map(([value, text]) => (
                  <option key={value} value={value}>
                    {text}
                  </option>
                ))}
              </select>
            )}
          </Field>
        </FilterForm>
      )}
      {Object.keys(errors).length > 0 ? (
        <InvalidFilter />
      ) : (
        <Suspense key={list} fallback={<ListLoading />}>
          <AnalysisResults
            filter={filter}
            values={values}
            active={active}
            page={page}
          />
        </Suspense>
      )}
    </Card>
  );
}

function Method() {
  return (
    <details className="chart-details basis-full">
      <summary>Nasıl hesaplanır?</summary>
      <ul className="method-list">
        <li>
          <strong>Günlük ortalama</strong> = son {WINDOW_DAYS} tamamlanmış
          gündeki stok çıkışı ÷ {WINDOW_DAYS}. Çıkış olmayan günler de sayılır;
          bugün sayılmaz.
        </li>
        <li>
          <strong>Yaklaşık yeterlilik</strong> = mevcut stok ÷ günlük ortalama.
          Tam güne aşağı yuvarlanır.
        </li>
        <li>
          <strong>Önerilen sipariş</strong> = günlük ortalama × (tedarik süresi
          + güvenlik günü) − mevcut stok. Tam adede yukarı yuvarlanır, sıfırın
          altına inmez.
        </li>
        <li>
          Açılış stoğu, stok girişi ve sayım düzeltmeleri tüketim sayılmaz.
          Arşivdeki ürünler listeye girmez.
        </li>
        <li>
          Ürün {WINDOW_DAYS} tam gün izlenmeden öneri hesaplanmaz. Ürünün
          eklendiği gün yarım kaldığı için sayılmaz.
        </li>
        <li>
          Kritik stok yalnız minimum stokla karşılaştırmadır; geçmiş kısa olsa
          da gösterilir. Minimum stok, önerilen miktara eklenmez.
        </li>
        <li>
          Mevsim, kampanya, rezervasyon ve yoldaki siparişler hesaba katılmaz.
        </li>
      </ul>
    </details>
  );
}

const counts: [Outcome, string][] = [
  ["siparis", "Sipariş önerilen"],
  ["kritik", "Kritik stok"],
  ["yeterli", "Sipariş önerilmeyen"],
  ["cikis-yok", "Çıkışı olmayan"],
  ["veri-yok", "Verisi yetersiz"],
];

function Counts({ products }: { products: AnalyzedProduct[] }) {
  return (
    <dl className="count-list">
      {counts.map(([outcome, label]) => {
        const count = products.filter((item) =>
          hasOutcome(item, outcome),
        ).length;
        const warn = outcome === "kritik" && count > 0;
        return (
          <div key={outcome} className={warn ? "count-critical" : undefined}>
            <dt>{label}</dt>
            <dd>
              {count.toLocaleString("tr-TR")}{" "}
              <span className="summary-unit">ürün</span>
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

async function AnalysisResults({
  filter,
  values,
  active,
  page,
}: {
  filter: AnalysisFilter;
  values: Record<AnalysisFilterKey, string>;
  active: string[];
  page: number;
}) {
  const { token } = await requireAdmin();
  const { search, categoryId, outcome } = filter;
  const { today, products } = await readAnalysis(token, search, categoryId);
  if (products.length === 0 && active.length === 0)
    return (
      <EmptyState
        icon="chart"
        title="Değerlendirilecek ürün yok"
        description="Etkin ürün eklediğinizde stok değerlendirmesi burada görünür. Arşivdeki ürünler analize girmez."
      />
    );
  const matching = selectAnalysis(products, outcome);
  const shown = pageOf(matching, page);
  const firstDay = addDays(today, -WINDOW_DAYS);
  const lastDay = addDays(today, -1);
  return (
    <>
      <div className="list-summary">
        <ActiveFilters active={active} />
        <p>
          <strong>
            Dönem: {formatDay(firstDay)} – {formatDay(lastDay)}
          </strong>{" "}
          <span className="muted">
            ({WINDOW_DAYS} tamamlanmış gün, Türkiye saati)
          </span>
        </p>
        {products.length > 0 && (
          <>
            <Counts products={products} />
            <p className="muted">
              Kritik ürün diğer sonuçlardan birinde de sayılır.
              {outcome &&
                " Sayılar, analiz sonucu filtresinden önceki ürünleri gösterir."}{" "}
              Önce stoğu bitenler, kritik olanlar ve sipariş önerilenler
              listelenir.
            </p>
          </>
        )}
        <ReportDownload
          report="analiz"
          values={values}
          total={matching.length}
          unit="ürün"
        />
      </div>
      {matching.length === 0 ? (
        <NoResults icon="chart" />
      ) : (
        <>
          <AnalysisTable
            products={shown.rows}
            firstDay={firstDay}
            lastDay={lastDay}
          />
          <Pagination
            label="Analiz sayfaları"
            unit="ürün"
            page={shown.page}
            pages={shown.pages}
            total={matching.length}
            href={(sayfa) => listHref(PATH, { ...values, sayfa }, HASH)}
          />
        </>
      )}
    </>
  );
}
