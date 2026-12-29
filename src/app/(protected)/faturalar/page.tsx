import type { Metadata } from "next";
import Link from "next/link";
import { PageHeading } from "@/components/layout/page-heading";
import { Pagination } from "@/components/lists/pagination";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireAdmin } from "@/lib/auth/access";
import { listInvoices } from "@/lib/invoices/data";
import { invoiceKinds, isInvoiceKind } from "@/lib/invoices/view";
import {
  formatDay,
  listHref,
  parsePage,
  type RawParams,
  readParam,
} from "@/lib/lists/params";
import { formatMoney } from "@/lib/validation/money";

export const metadata: Metadata = { title: "Faturalar" };

export default async function InvoicesPage({
  searchParams,
}: {
  searchParams: Promise<RawParams>;
}) {
  const { token } = await requireAdmin();
  const raw = await searchParams;
  const wanted = readParam(raw, "tur");
  const kind = isInvoiceKind(wanted) ? wanted : null;
  const { invoices, total, all, page, pages } = await listInvoices(
    token,
    kind,
    parsePage(raw),
  );
  return (
    <div className="page-stack">
      <PageHeading
        title="Faturalar"
        description="Alış ve satış faturalarınızın kaydı. Resmî e-Fatura göndermez."
        guide={[
          "“Fatura ekle”ye basın; alış veya satış faturasını seçin.",
          "Firmayı, fatura numarasını ve ürünleri yazın. KDV ve toplam kendiliğinden hesaplanır.",
          "“Stoğu da güncelle” işaretliyse mal aynı anda stoğa girer veya stoktan düşer.",
        ]}
      >
        <Link href="/faturalar/yeni" className="button button-primary">
          Fatura ekle
        </Link>
      </PageHeading>
      <nav aria-label="Fatura türü" className="tabs">
        {[["", "Hepsi"], ...Object.entries(invoiceKinds)].map(
          ([value, label]) => (
            <Link
              key={value}
              href={listHref("/faturalar", { tur: value })}
              prefetch={false}
              aria-current={value === (kind ?? "") ? "true" : undefined}
            >
              {label}
            </Link>
          ),
        )}
      </nav>
      <Card>
        {invoices.length === 0 ? (
          <EmptyState
            icon="report"
            title={all === 0 ? "Henüz fatura yok" : "Bu türde fatura yok"}
            description={
              all === 0
                ? "İlk faturanızı ekleyin. İsterseniz stok da aynı anda güncellenir."
                : "Yukarıdan başka bir tür seçin."
            }
          />
        ) : (
          <>
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Firma / müşteri</th>
                  <th scope="col">Tür</th>
                  <th scope="col">Tarih</th>
                  <th scope="col" className="number">
                    KDV dahil
                  </th>
                  <th scope="col">İşlem</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((invoice) => (
                  <tr key={invoice.id}>
                    <th scope="row">
                      {invoice.party}{" "}
                      <span className="muted block">
                        {invoice.number} · {invoice.lines} ürün
                      </span>
                    </th>
                    <td data-label="Tür">
                      {invoice.cancelled ? (
                        <Badge tone="neutral">İptal edildi</Badge>
                      ) : (
                        <Badge
                          tone={invoice.kind === "sale" ? "info" : "success"}
                        >
                          {invoiceKinds[invoice.kind]}
                        </Badge>
                      )}
                    </td>
                    <td data-label="Tarih">{formatDay(invoice.day)}</td>
                    <td data-label="KDV dahil" className="number">
                      {formatMoney(invoice.gross)}
                    </td>
                    <td>
                      <Link
                        href={`/faturalar/${invoice.id}`}
                        prefetch={false}
                        className="button button-secondary"
                        aria-label={`${invoice.number} numaralı faturayı aç`}
                      >
                        Aç
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Pagination
              label="Fatura sayfaları"
              unit="fatura"
              page={page}
              pages={pages}
              total={total}
              href={(sayfa) => listHref("/faturalar", { tur: kind, sayfa })}
            />
          </>
        )}
      </Card>
    </div>
  );
}
