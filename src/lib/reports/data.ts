import "server-only";
import { readAnalysis } from "@/lib/analysis/data";
import { parseAnalysisFilter } from "@/lib/analysis/filter";
import { selectAnalysis, WINDOW_DAYS } from "@/lib/analysis/suggestion";
import { type RawParams, readParam } from "@/lib/lists/params";
import { listMovementProducts, listMovements } from "@/lib/movements/data";
import { parseMovementFilter } from "@/lib/movements/filter";
import { readValuation } from "@/lib/overview/data";
import { classify } from "@/lib/overview/valuation";
import { listCategoryOptions, listProducts } from "@/lib/products/data";
import { parseProductFilter } from "@/lib/products/filter";
import { isUuid } from "@/lib/products/input";
import {
  analysisColumns,
  movementColumns,
  productColumns,
  valuationColumns,
} from "./columns";
import { type Column, REPORT_MAX_ROWS, toCsv } from "./csv";

export type Report =
  | { ok: true; csv: string; rows: number }
  | { ok: false; status: 400 | 404 | 422; message: string };

const invalid = (errors: Record<string, string>): Report => ({
  ok: false,
  status: 400,
  message: `Filtre geçersiz, dosya oluşturulmadı. ${Object.values(errors).join(" ")}`,
});

function build<Row>(
  columns: Column<Row>[],
  rows: Row[],
  complete: boolean,
): Report {
  if (!complete)
    return {
      ok: false,
      status: 422,
      message: `Bu sonuç ${REPORT_MAX_ROWS.toLocaleString("tr-TR")} satırdan uzun, dosya oluşturulmadı. Filtreyi daraltıp yeniden deneyin.`,
    };
  if (rows.length === 0)
    return {
      ok: false,
      status: 404,
      message: "Bu filtrelere uyan kayıt yok, dosya oluşturulmadı.",
    };
  return { ok: true, csv: toCsv(columns, rows), rows: rows.length };
}

// The filters and queries are those of the pages. A report is one long page
// without the marker of an older list, so it has every row there is right now.
export const reports = {
  async urunler(token: string, raw: RawParams) {
    const { filter, errors } = parseProductFilter(
      raw,
      await listCategoryOptions(token),
    );
    if (Object.keys(errors).length > 0) return invalid(errors);
    const list = await listProducts(token, filter, 1, REPORT_MAX_ROWS);
    return build(productColumns, list.products, list.pages === 1);
  },
  async hareketler(token: string, raw: RawParams) {
    // Only the product of the filter is needed, not the whole list.
    const id = readParam(raw, "gecmisUrun");
    const products = isUuid(id) ? await listMovementProducts(token, id) : [];
    const { filter, errors } = parseMovementFilter(raw, products);
    if (Object.keys(errors).length > 0) return invalid(errors);
    const list = await listMovements(token, filter, 1, null, REPORT_MAX_ROWS);
    return build(movementColumns, list.movements, list.pages === 1);
  },
  async analiz(token: string, raw: RawParams) {
    const { filter, errors } = parseAnalysisFilter(
      raw,
      await listCategoryOptions(token),
    );
    if (Object.keys(errors).length > 0) return invalid(errors);
    const { search, categoryId, outcome } = filter;
    const { today, products } = await readAnalysis(token, search, categoryId);
    const rows = selectAnalysis(products, outcome);
    return build(
      analysisColumns(today, WINDOW_DAYS),
      rows,
      rows.length <= REPORT_MAX_ROWS,
    );
  },
  async degerleme(token: string, _raw: RawParams) {
    const { products } = await readValuation(token);
    const classes = new Map(
      classify(products).map(({ product, abc }) => [product.id, abc]),
    );
    return build(
      valuationColumns(classes),
      products,
      products.length <= REPORT_MAX_ROWS,
    );
  },
};
export type ReportName = keyof typeof reports;
export const isReportName = (name: string): name is ReportName =>
  Object.hasOwn(reports, name);
