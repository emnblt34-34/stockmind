"use client";

import Link from "next/link";
import { useState } from "react";
import { saveDraft } from "@/app/(protected)/siparisler/actions";
import { LineError, QuantityInput } from "@/components/batches/line-parts";
import { ProductPicker } from "@/components/batches/product-picker";
import { useSubmit } from "@/components/batches/use-submit";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { Notice } from "@/components/ui/notice";
import { MAX_LINES } from "@/lib/batches/input";
import { adet } from "@/lib/movements/input";
import type { PickerProduct, SupplierOption } from "@/lib/products/data";
import { NOTE_MAX } from "@/lib/suppliers/input";
import { formatMoney, parsePrice, priceText } from "@/lib/validation/money";
import { parseWholeNumber } from "@/lib/validation/whole-number";

export type OrderFormLine = { id: string; quantity: string; price: string };
export type OrderNeed = {
  id: string;
  /** Suggested items without those on their way; 0 for critical stock only. */
  quantity: number;
};

export function OrderForm({
  orderId,
  products,
  suppliers,
  needs,
  revision,
  initial,
}: {
  orderId: string;
  products: PickerProduct[];
  suppliers: SupplierOption[];
  needs: OrderNeed[];
  /** The saved version shown here; 0 for a new order. */
  revision: number;
  initial: {
    supplierId: string;
    expectedOn: string;
    note: string;
    lines: OrderFormLine[];
  };
}) {
  const [supplierId, setSupplierId] = useState(initial.supplierId);
  const [expectedOn, setExpectedOn] = useState(initial.expectedOn);
  const [note, setNote] = useState(initial.note);
  const [lines, setLines] = useState(initial.lines);
  const { state, pending, submit } = useSubmit(saveDraft, orderId);
  const byId = new Map(products.map((product) => [product.id, product]));

  const rows = lines.flatMap((line) => {
    const product = byId.get(line.id);
    if (!product) return [];
    const amount = parseWholeNumber(line.quantity, 1);
    const price = parsePrice(line.price);
    return [{ ...line, product, amount, parsed: price }];
  });
  const complete = rows.every(
    ({ amount, parsed }) => amount.ok && parsed.ok && parsed.value !== null,
  );
  const total = rows.reduce(
    (sum, { amount, parsed }) =>
      sum + (amount.ok && parsed.ok ? amount.value * (parsed.value ?? 0) : 0),
    0,
  );
  // Products of another supplier are not suggested for this one.
  const suggested = needs.filter(({ id }) => {
    const product = byId.get(id);
    return (
      product &&
      supplierId &&
      (product.supplierId === null || product.supplierId === supplierId) &&
      !lines.some((line) => line.id === id)
    );
  });
  const toLine = (product: PickerProduct, quantity: number): OrderFormLine => ({
    id: product.id,
    quantity: quantity > 0 ? String(quantity) : "",
    price: priceText(product.purchasePrice),
  });
  const change = (id: string, part: Partial<OrderFormLine>) =>
    setLines((all) =>
      all.map((line) => (line.id === id ? { ...line, ...part } : line)),
    );
  const send = (place: boolean) =>
    submit({
      supplierId,
      expectedOn,
      note,
      revision,
      place,
      lines: rows.map(({ id, quantity, price }) => ({
        productId: id,
        quantity,
        unitPrice: price,
      })),
    });

  return (
    <form
      className="page-stack"
      aria-busy={pending}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        send(false);
      }}
    >
      {state.message && (
        <Notice id="siparis-sonuc" ok={state.ok} focusKey={state}>
          {state.message}
        </Notice>
      )}
      <Card>
        <div className="section-heading">
          <h2>1. Kimden, ne zaman?</h2>
        </div>
        <div className="form-section">
          <div className="field-row">
            <Field id="siparis-tedarikci" label="Tedarikçi">
              {(control) => (
                <select
                  {...control}
                  required
                  value={supplierId}
                  disabled={pending}
                  onChange={(event) => setSupplierId(event.target.value)}
                >
                  <option value="">Tedarikçi seçin</option>
                  {suppliers.map((supplier) => (
                    <option key={supplier.id} value={supplier.id}>
                      {supplier.name}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field
              id="siparis-tarih"
              label="Beklenen teslim günü (isteğe bağlı)"
              help="Geçerse kontrol panelinde “gecikti” uyarısı çıkar."
            >
              {(control) => (
                <input
                  {...control}
                  type="date"
                  value={expectedOn}
                  disabled={pending}
                  onChange={(event) => setExpectedOn(event.target.value)}
                />
              )}
            </Field>
          </div>
          <Field id="siparis-not" label="Not (isteğe bağlı)">
            {(control) => (
              <input
                {...control}
                autoComplete="off"
                maxLength={NOTE_MAX}
                value={note}
                disabled={pending}
                onChange={(event) => setNote(event.target.value)}
              />
            )}
          </Field>
        </div>
      </Card>
      <Card>
        <div className="section-heading">
          <h2>2. Hangi ürünler?</h2>
          <Button
            variant="secondary"
            disabled={pending || suggested.length === 0}
            onClick={() =>
              setLines((all) =>
                [
                  ...all,
                  ...suggested.flatMap(({ id, quantity }) => {
                    const product = byId.get(id);
                    return product ? [toLine(product, quantity)] : [];
                  }),
                ].slice(0, MAX_LINES),
              )
            }
          >
            <Icon name="chart" />
            Önerilenleri ekle ({suggested.length})
          </Button>
          <p className="muted basis-full">
            {supplierId
              ? "Öneri, son 30 günün çıkışından gelir ve yoldaki ürünler düşülür. Kritik ama geçmişi kısa ürünlerde adedi siz yazarsınız."
              : "Önerileri görmek için önce tedarikçi seçin."}
          </p>
        </div>
        <div className="form-section">
          <ProductPicker
            products={products}
            chosen={new Set(lines.map((line) => line.id))}
            disabled={pending || lines.length >= MAX_LINES}
            onPick={(product) =>
              setLines((all) =>
                all.some((line) => line.id === product.id)
                  ? all.map((line) => {
                      if (line.id !== product.id) return line;
                      const current = parseWholeNumber(line.quantity);
                      return {
                        ...line,
                        quantity: String((current.ok ? current.value : 0) + 1),
                      };
                    })
                  : [...all, toLine(product, 1)],
              )
            }
          />
        </div>
        {rows.length === 0 ? (
          <EmptyState
            icon="cart"
            title="Siparişte ürün yok"
            description="Yukarıdan ürün arayın veya önerilenleri ekleyin."
          />
        ) : (
          <ul className="line-list" aria-label="Sipariş satırları">
            {rows.map(({ id, product, quantity, price, amount, parsed }) => {
              const field = `siparis-${id}`;
              const error =
                state.lineErrors[id] ??
                (quantity && !amount.ok
                  ? amount.message
                  : parsed.ok
                    ? undefined
                    : parsed.message);
              return (
                <li key={id}>
                  <div className="row-main">
                    <strong>{product.name}</strong>
                    <span className="muted">
                      <span className="sku">{product.sku}</span> · Stok{" "}
                      {adet(product.stock)}
                    </span>
                    <LineError id={field}>{error}</LineError>
                  </div>
                  <div className="row-actions">
                    <QuantityInput
                      id={field}
                      label={`${product.name} adedi`}
                      value={quantity}
                      onChange={(value) => change(id, { quantity: value })}
                      disabled={pending}
                      error={error}
                    />
                    <div className="count-field">
                      <label htmlFor={`${field}-fiyat`}>
                        Birim ₺<span className="sr-only">: {product.name}</span>
                      </label>
                      <input
                        id={`${field}-fiyat`}
                        inputMode="decimal"
                        autoComplete="off"
                        maxLength={14}
                        value={price}
                        disabled={pending}
                        aria-invalid={parsed.ok ? undefined : true}
                        onChange={(event) =>
                          change(id, { price: event.target.value })
                        }
                      />
                    </div>
                    <Button
                      variant="secondary"
                      aria-label={`${product.name} ürününü siparişten çıkar`}
                      disabled={pending}
                      onClick={() =>
                        setLines((all) => all.filter((line) => line.id !== id))
                      }
                    >
                      <Icon name="close" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {rows.length > 0 && (
          <p className="order-total">
            Toplam{" "}
            <strong>
              {complete ? formatMoney(total) : "Eksik fiyat veya adet var"}
            </strong>
          </p>
        )}
      </Card>
      <div className="form-actions">
        <Link href="/siparisler" className="button button-secondary">
          Vazgeç
        </Link>
        <Button
          type="submit"
          variant="secondary"
          disabled={pending || rows.length === 0}
        >
          Taslak olarak kaydet
        </Button>
        <Button
          disabled={pending || rows.length === 0}
          onClick={() => send(true)}
        >
          {pending ? "Kaydediliyor…" : "Siparişi verildi olarak kaydet"}
        </Button>
      </div>
      <p className="muted">
        StockMind tedarikçiye mesaj göndermez. Siparişi yazdırıp veya telefonla
        siz iletirsiniz; burada takibi yapılır.
      </p>
    </form>
  );
}
