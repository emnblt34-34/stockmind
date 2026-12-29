"use client";

import { useState } from "react";
import { addInvoice } from "@/app/(protected)/faturalar/actions";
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
import {
  type InvoiceKind,
  invoiceKinds,
  invoiceTotal,
  lineTotal,
  NUMBER_MAX,
  PARTY_MAX,
  parseInvoiceLine,
  VAT_RATES,
} from "@/lib/invoices/view";
import type { PickerProduct } from "@/lib/products/data";
import { NOTE_MAX } from "@/lib/suppliers/input";
import { formatMoney, priceText } from "@/lib/validation/money";
import { parseWholeNumber } from "@/lib/validation/whole-number";

type Line = { id: string; quantity: string; price: string; vat: string };
const help: Record<InvoiceKind, string> = {
  purchase: "Firmadan aldığınız mal",
  sale: "Müşteriye sattığınız mal",
};
const usual = (product: PickerProduct, kind: InvoiceKind) =>
  priceText(kind === "purchase" ? product.purchasePrice : product.salePrice);

export function InvoiceForm({
  requestId,
  products,
  suppliers,
  today,
  nextNumber,
}: {
  requestId: string;
  products: PickerProduct[];
  suppliers: string[];
  today: string;
  nextNumber: string;
}) {
  const [kind, setKind] = useState<InvoiceKind>("purchase");
  const [number, setNumber] = useState("");
  const [party, setParty] = useState("");
  const [day, setDay] = useState(today);
  const [note, setNote] = useState("");
  const [movesStock, setMovesStock] = useState(true);
  const [lines, setLines] = useState<Line[]>([]);
  const { state, pending, submit } = useSubmit(addInvoice, requestId);
  const byId = new Map(products.map((product) => [product.id, product]));

  const rows = lines.flatMap((line) => {
    const product = byId.get(line.id);
    if (!product) return [];
    const read = parseInvoiceLine({
      quantity: line.quantity,
      unitPrice: line.price,
      vatRate: line.vat,
    });
    return [{ line, product, read }];
  });
  const valid = rows.flatMap(({ read }) =>
    typeof read === "string" ? [] : [read],
  );
  const total = invoiceTotal(valid);

  const change = (id: string, part: Partial<Line>) =>
    setLines((all) =>
      all.map((line) => (line.id === id ? { ...line, ...part } : line)),
    );
  function choose(next: InvoiceKind) {
    setKind(next);
    if (next === "sale" && !number) setNumber(nextNumber);
    if (next === "purchase" && number === nextNumber) setNumber("");
    // A price typed by hand stays; the usual one follows the kind.
    setLines((all) =>
      all.map((line) => {
        const product = byId.get(line.id);
        return product && line.price === usual(product, kind)
          ? { ...line, price: usual(product, next) }
          : line;
      }),
    );
  }

  return (
    <form
      className="page-stack"
      aria-busy={pending}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        submit({
          kind,
          number,
          party,
          day,
          note,
          movesStock,
          lines: rows.map(({ line }) => ({
            productId: line.id,
            quantity: line.quantity,
            unitPrice: line.price,
            vatRate: line.vat,
          })),
        });
      }}
    >
      {state.message && (
        <Notice id="fatura-sonuc" ok={state.ok} focusKey={state}>
          {state.message}
        </Notice>
      )}
      <fieldset className="mode-choice" disabled={pending}>
        <legend className="sr-only">Fatura türü</legend>
        {(Object.keys(invoiceKinds) as InvoiceKind[]).map((value) => (
          <label key={value} className="mode">
            <input
              type="radio"
              name="tur"
              value={value}
              checked={kind === value}
              onChange={() => choose(value)}
            />
            <span>
              <strong>{invoiceKinds[value]}</strong>
              <span className="muted">{help[value]}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <div className="form-with-summary">
        <div className="page-stack">
          <Card>
            <div className="form-section">
              <div className="field-row">
                <Field
                  id="fatura-firma"
                  label={kind === "purchase" ? "Firma" : "Müşteri"}
                >
                  {(control) => (
                    <input
                      {...control}
                      list={kind === "purchase" ? "firmalar" : undefined}
                      autoComplete="off"
                      maxLength={PARTY_MAX}
                      value={party}
                      disabled={pending}
                      onChange={(event) => setParty(event.target.value)}
                    />
                  )}
                </Field>
                <Field id="fatura-no" label="Fatura no">
                  {(control) => (
                    <input
                      {...control}
                      autoComplete="off"
                      maxLength={NUMBER_MAX}
                      value={number}
                      disabled={pending}
                      onChange={(event) => setNumber(event.target.value)}
                    />
                  )}
                </Field>
              </div>
              <datalist id="firmalar">
                {suppliers.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
              <div className="field-row">
                <Field id="fatura-tarih" label="Fatura tarihi">
                  {(control) => (
                    <input
                      {...control}
                      type="date"
                      max={today}
                      value={day}
                      disabled={pending}
                      onChange={(event) => setDay(event.target.value)}
                    />
                  )}
                </Field>
                <Field id="fatura-not" label="Not (isteğe bağlı)">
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
            </div>
          </Card>
          <Card>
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
                          const now = parseWholeNumber(line.quantity);
                          return {
                            ...line,
                            quantity: String((now.ok ? now.value : 0) + 1),
                          };
                        })
                      : [
                          ...all,
                          {
                            id: product.id,
                            quantity: "1",
                            price: usual(product, kind),
                            vat: "20",
                          },
                        ],
                  )
                }
              />
            </div>
            {rows.length === 0 ? (
              <EmptyState
                icon="report"
                title="Faturada ürün yok"
                description="Yukarıdan ürünü arayın veya barkodunu okutun."
              />
            ) : (
              <ul className="line-list" aria-label="Fatura satırları">
                {rows.map(({ line, product, read }) => {
                  const field = `fatura-${line.id}`;
                  const error =
                    state.lineErrors[line.id] ??
                    (typeof read === "string" && line.quantity && line.price
                      ? read
                      : undefined);
                  return (
                    <li key={line.id}>
                      <div className="row-main">
                        <strong>{product.name}</strong>
                        <span className="muted">
                          <span className="sku">{product.sku}</span>
                          {typeof read !== "string" &&
                            ` · ${formatMoney(
                              lineTotal(
                                read.quantity,
                                read.unitPrice,
                                read.vatRate,
                              ).net,
                            )} + KDV`}
                        </span>
                        <LineError id={field}>{error}</LineError>
                      </div>
                      <div className="row-actions">
                        <QuantityInput
                          id={field}
                          label={`${product.name} adedi`}
                          value={line.quantity}
                          onChange={(quantity) => change(line.id, { quantity })}
                          disabled={pending}
                          error={error}
                        />
                        <div className="count-field">
                          <label htmlFor={`${field}-fiyat`}>
                            Birim ₺
                            <span className="sr-only">: {product.name}</span>
                          </label>
                          <input
                            id={`${field}-fiyat`}
                            inputMode="decimal"
                            autoComplete="off"
                            maxLength={14}
                            value={line.price}
                            disabled={pending}
                            onChange={(event) =>
                              change(line.id, { price: event.target.value })
                            }
                          />
                        </div>
                        <div className="count-field">
                          <label htmlFor={`${field}-kdv`}>
                            KDV
                            <span className="sr-only">: {product.name}</span>
                          </label>
                          <select
                            id={`${field}-kdv`}
                            value={line.vat}
                            disabled={pending}
                            onChange={(event) =>
                              change(line.id, { vat: event.target.value })
                            }
                          >
                            {VAT_RATES.map((rate) => (
                              <option key={rate} value={rate}>
                                %{rate}
                              </option>
                            ))}
                          </select>
                        </div>
                        <Button
                          variant="secondary"
                          aria-label={`${product.name} ürününü faturadan çıkar`}
                          disabled={pending}
                          onClick={() =>
                            setLines((all) =>
                              all.filter(({ id }) => id !== line.id),
                            )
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
          </Card>
        </div>
        <Card className="sticky-card">
          <div className="section-heading">
            <h2>Özet</h2>
          </div>
          <div className="form-section">
            <dl className="summary-list" id="fatura-toplam">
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
                <dd>
                  {valid.length === rows.length
                    ? formatMoney(total.gross)
                    : "Eksik satır var"}
                </dd>
              </div>
            </dl>
            <p className="muted">Birim fiyatları KDV hariç yazın.</p>
            <label className="check-line">
              <input
                type="checkbox"
                checked={movesStock}
                disabled={pending}
                onChange={(event) => setMovesStock(event.target.checked)}
              />
              <span aria-hidden="true" className="check-mark" />
              <span>
                <strong>Stoğu da güncelle</strong>
                <span className="muted block">
                  {kind === "purchase"
                    ? "Mal stoğa girer. Siparişten teslim aldıysanız işareti kaldırın."
                    : "Mal stoktan düşer. Satışı daha önce girdiyseniz işareti kaldırın."}
                </span>
              </span>
            </label>
            <Button type="submit" disabled={pending || rows.length === 0}>
              {pending ? "Kaydediliyor…" : "Faturayı kaydet"}
            </Button>
          </div>
        </Card>
      </div>
    </form>
  );
}
