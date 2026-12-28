import { listHref } from "@/lib/lists/params";
import { REPORT_MAX_ROWS } from "@/lib/reports/csv";
import type { ReportName } from "@/lib/reports/data";
import { DownloadLink } from "./download-link";

/** Beside the result it exports, so that it never means an unapplied filter. */
export function ReportDownload({
  report,
  values,
  total,
  unit,
}: {
  report: ReportName;
  /** The applied filters, as they are in the address. */
  values: Record<string, string>;
  total: number;
  /** What is counted, e.g. "ürün". */
  unit: string;
}) {
  if (total === 0) return null;
  const limit = REPORT_MAX_ROWS.toLocaleString("tr-TR");
  if (total > REPORT_MAX_ROWS)
    return (
      <p className="report-download muted">
        CSV raporu en fazla {limit} satır içerir. Rapor almak için filtreyi
        daraltın.
      </p>
    );
  return (
    <DownloadLink
      href={listHref(`/api/rapor/${report}`, values)}
      help={`Bütün sayfalar: ${total.toLocaleString("tr-TR")} ${unit}`}
    />
  );
}
