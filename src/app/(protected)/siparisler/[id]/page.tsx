import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeading } from "@/components/layout/page-heading";
import { OrderForm } from "@/components/orders/order-form";
import { ReceiveForm } from "@/components/orders/receive-form";
import { OrderStatusForm } from "@/components/orders/status-form";
import { StatusBadge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { PrintButton } from "@/components/ui/print-button";
import { requireAdmin } from "@/lib/auth/access";
import { formatDay, type RawParams, readParam } from "@/lib/lists/params";
import { adet } from "@/lib/movements/input";
import { getOrder } from "@/lib/orders/data";
import { readNeeds } from "@/lib/orders/needs";
import { describeOrder } from "@/lib/orders/view";
import { listPickerProducts, listSupplierOptions } from "@/lib/products/data";
import { isUuid } from "@/lib/products/input";
import { readBusiness } from "@/lib/settings/data";
import { formatMoney, priceText } from "@/lib/validation/money";

export const metadata: Metadata = { title: "Sipariş" };

const results: Record<string, string> = {
  verildi:
    "Sipariş kaydedildi ve yolda olarak işaretlendi. Ürünler gelince bu sayfadan teslim alın.",
  taslak:
    "Taslak kaydedildi. Tedarikçiye ilettiğinizde “Siparişi verdim”e basın.",
};

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<RawParams>;
}) {
  const { token } = await requireAdmin();
  const { id } = await params;
  const order = isUuid(id) ? await getOrder(token, id) : null;
  if (!order) notFound();
  const result = readParam(await searchParams, "sonuc");
  const draft = order.status === "draft";
  const [business, form] = await Promise.all([
    readBusiness(token),
    draft
      ? Promise.all([
          listPickerProducts(token),
          listSupplierOptions(token),
          readNeeds(token),
        ])
      : null,
  ]);
  return (
    <div className="page-stack">
      <Link href="/siparisler" className="text-link no-print">
        ← Siparişlere dön
      </Link>
      <PageHeading
        title={`Sipariş #${order.number}`}
        description={`${order.supplier} · ${order.lines} ürün, ${adet(order.quantity)}`}
      >
        <StatusBadge status={describeOrder(order, order.today)} />
        <PrintButton />
      </PageHeading>
      {Object.hasOwn(results, result) && order.status !== "cancelled" && (
        <Notice id="siparis-kaydedildi" ok focusKey={result}>
          {results[result]}
        </Notice>
      )}
      <OrderStatusForm id={order.id} status={order.status} />
      <ReceiveForm
        orderId={order.id}
        open={order.status === "ordered"}
        items={order.items}
        requestId={randomUUID()}
      />
      <Card>
        <div className="section-heading">
          <h2>Sipariş bilgileri</h2>
        </div>
        <div className="order-parties">
          <div>
            <p className="muted">Sipariş veren</p>
            <strong>{business.name}</strong>
            {business.phone && <p>{business.phone}</p>}
            {business.address && <p>{business.address}</p>}
          </div>
          <div>
            <p className="muted">Tedarikçi</p>
            <strong>{order.supplier}</strong>
            {order.contact && <p>{order.contact}</p>}
            {order.phone && <p>{order.phone}</p>}
            {order.email && <p>{order.email}</p>}
          </div>
          <div>
            <p className="muted">Beklenen teslim</p>
            <strong>
              {order.expectedOn ? formatDay(order.expectedOn) : "Belirtilmedi"}
            </strong>
            {order.note && <p>Not: {order.note}</p>}
          </div>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">Ürün</th>
              <th scope="col" className="number">
                İstenen
              </th>
              <th scope="col" className="number">
                Gelen
              </th>
              <th scope="col" className="number">
                Birim fiyat
              </th>
              <th scope="col" className="number">
                Tutar
              </th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item.productId}>
                <th scope="row">
                  {item.name}{" "}
                  <span className="sku muted block">{item.sku}</span>
                </th>
                <td data-label="İstenen" className="number">
                  {adet(item.quantity)}
                </td>
                <td data-label="Gelen" className="number">
                  {adet(item.received)}
                </td>
                <td data-label="Birim fiyat" className="number">
                  {item.unitPrice === null ? "—" : formatMoney(item.unitPrice)}
                </td>
                <td data-label="Tutar" className="number">
                  {item.unitPrice === null
                    ? "—"
                    : formatMoney(item.unitPrice * item.quantity)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="order-total">
          Toplam{" "}
          <strong>
            {order.total === null
              ? "Fiyatı yazılmamış ürün var"
              : formatMoney(order.total)}
          </strong>
        </p>
      </Card>
      {form && (
        <details className="edit-details no-print">
          <summary>Taslağı düzenle</summary>
          <OrderForm
            key={order.revision}
            orderId={order.id}
            products={form[0]}
            suppliers={form[1]}
            needs={form[2]}
            revision={order.revision}
            initial={{
              supplierId: order.supplierId,
              expectedOn: order.expectedOn ?? "",
              note: order.note ?? "",
              lines: order.items.map((item) => ({
                id: item.productId,
                quantity: String(item.quantity),
                price: priceText(item.unitPrice),
              })),
            }}
          />
        </details>
      )}
    </div>
  );
}
