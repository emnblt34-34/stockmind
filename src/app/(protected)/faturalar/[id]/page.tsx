import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CancelInvoice } from "@/components/invoices/cancel-form";
import { PageHeading } from "@/components/layout/page-heading";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { PrintButton } from "@/components/ui/print-button";
import { requireAdmin } from "@/lib/auth/access";
import { getInvoice } from "@/lib/invoices/data";
import { invoiceKinds, invoiceTotal, lineTotal } from "@/lib/invoices/view";
import { formatDay, type RawParams, readParam } from "@/lib/lists/params";
import { adet } from "@/lib/movements/input";
import { isUuid } from "@/lib/products/input";
import { readBusiness } from "@/lib/settings/data";
import { formatMoney } from "@/lib/validation/money";

export const metadata: Metadata = { title: "Fatura" };

export default async function InvoicePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<RawParams>;
}) {
  const { token } = await requireAdmin();
  const { id } = await params;
  const invoice = isUuid(id) ? await getInvoice(token, id) : null;
  if (!invoice) notFound();
  const result = readParam(await searchParams, "sonuc");
  const business = await readBusiness(token);
  const total = invoiceTotal(invoice.items);
  const purchase = invoice.kind === "purchase";
  return (
    <div className="page-stack">
      <Link href="/faturalar" className="text-link no-print">
        ← Faturalara dön
      </Link>
      <PageHeading
        title={`Fatura ${invoice.number}`}
        description={`${invoiceKinds[invoice.kind]} · ${formatDay(invoice.day)}`}
      >
        {invoice.cancelled && <Badge tone="neutral">İptal edildi</Badge>}
        <PrintButton />
      </PageHeading>
      {result === "kaydedildi" && !invoice.cancelled && (
        <Notice id="fatura-kaydedildi" ok focusKey={result}>
          Fatura kaydedildi.{" "}
          {invoice.movesStock
            ? purchase
              ? "Ürünler stoğa girdi."
              : "Ürünler stoktan düştü."
            : "Stok değiştirilmedi."}
        </Notice>
      )}
      {result === "iptal" && invoice.cancelled && (
        <Notice id="fatura-iptal" ok focusKey={result}>
          Fatura iptal edildi.
          {invoice.movesStock && " Stok geri alındı."}
        </Notice>
      )}
      <Card>
        <div className="order-parties">
          <div>
            <p className="muted">{purchase ? "Satan firma" : "Müşteri"}</p>
            <strong>{invoice.party}</strong>
          </div>
          <div>
            <p className="muted">{purchase ? "Alan" : "Satan"}</p>
            <strong>{business.name}</strong>
            {business.phone && <p>{business.phone}</p>}
            {business.address && <p>{business.address}</p>}
          </div>
          <div>
            <p className="muted">Stok</p>
            <strong>
              {invoice.movesStock
                ? "Bu faturayla güncellendi"
                : "Bu faturayla değişmedi"}
            </strong>
            {invoice.note && <p>Not: {invoice.note}</p>}
          </div>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">Ürün</th>
              <th scope="col" className="number">
                Adet
              </th>
              <th scope="col" className="number">
                Birim fiyat
              </th>
              <th scope="col" className="number">
                KDV
              </th>
              <th scope="col" className="number">
                KDV hariç
              </th>
            </tr>
          </thead>
          <tbody>
            {invoice.items.map((item) => {
              const { net, vat } = lineTotal(
                item.quantity,
                item.unitPrice,
                item.vatRate,
              );
              return (
                <tr key={item.productId}>
                  <th scope="row">
                    {item.name}{" "}
                    <span className="sku muted block">{item.sku}</span>
                  </th>
                  <td data-label="Adet" className="number">
                    {adet(item.quantity)}
                  </td>
                  <td data-label="Birim fiyat" className="number">
                    {formatMoney(item.unitPrice)}
                  </td>
                  <td data-label="KDV" className="number">
                    %{item.vatRate} · {formatMoney(vat)}
                  </td>
                  <td data-label="KDV hariç" className="number">
                    {formatMoney(net)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <dl className="summary-list invoice-total">
          <div>
            <dt>Ara toplam</dt>
            <dd>{formatMoney(total.net)}</dd>
          </div>
          <div>
            <dt>KDV</dt>
            <dd>{formatMoney(total.vat)}</dd>
          </div>
          <div className="summary-total">
            <dt>Genel toplam</dt>
            <dd>{formatMoney(total.gross)}</dd>
          </div>
        </dl>
      </Card>
      <p className="muted">
        Bu sayfa işletmenin kendi kaydıdır; resmî fatura veya e-Fatura yerine
        geçmez.
      </p>
      {!invoice.cancelled && (
        <CancelInvoice id={invoice.id} movesStock={invoice.movesStock} />
      )}
    </div>
  );
}
