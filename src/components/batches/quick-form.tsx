"use client";

import Link from "next/link";
import { useState } from "react";
import { saveBatch } from "@/app/(protected)/hizli-islem/actions";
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
import { adet, REASON_MAX } from "@/lib/movements/input";
import type { PickerProduct } from "@/lib/products/data";
import { formatMoney } from "@/lib/validation/money";
import { parseWholeNumber } from "@/lib/validation/whole-number";

type Mode = "out" | "in";
const modes: Record<Mode, { title: string; help: string }> = {
  out: { title: "Satış / çıkış", help: "Stoktan düşer" },
  in: { title: "Mal girişi", help: "Stoğa ekler" },
};

export function QuickForm({
  products,
  mode: initialMode,
  productId,
  requestId,
}: {
  products: PickerProduct[];
  mode: Mode;
  productId?: string;
  requestId: string;
}) {
  const [mode, setMode] = useState(initialMode);
  const [lines, setLines] = useState<{ id: string; quantity: string }[]>(
    productId ? [{ id: productId, quantity: "1" }] : [],
  );
  const [reason, setReason] = useState("");
  const { state, pending, submit } = useSubmit(saveBatch, requestId);
  const byId = new Map(products.map((product) => [product.id, product]));

  const rows = lines.flatMap(({ id, quantity }) => {
    // The product may have been archived in another window meanwhile.
    const product = byId.get(id);
    if (!product) return [];
    const amount = parseWholeNumber(quantity, 1);
    const count = amount.ok ? amount.value : 0;
    const after = product.stock + (mode === "in" ? count : -count);
    return [{ product, quantity, amount, count, after }];
  });
  const items = rows.reduce((sum, row) => sum + row.count, 0);
  const priced = rows.every(({ product }) => product.salePrice !== null);
  const total = rows.reduce(
    (sum, { product, count }) => sum + (product.salePrice ?? 0) * count,
    0,
  );

  const change = (id: string, quantity: string) =>
    setLines((all) =>
      all.map((line) => (line.id === id ? { id, quantity } : line)),
    );
  const pick = ({ id }: PickerProduct) =>
    setLines((all) => {
      if (!all.some((line) => line.id === id))
        return [{ id, quantity: "1" }, ...all];
      return all.map((line) => {
        if (line.id !== id) return line;
        const current = parseWholeNumber(line.quantity);
        return {
          id,
          quantity: String((current.ok ? current.value : 0) + 1),
        };
      });
    });

  return (
    <form
      className="page-stack"
      aria-busy={pending}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        submit(
          {
            type: mode,
            reason,
            lines: rows.map(({ product, quantity }) => ({
              productId: product.id,
              quantity,
            })),
          },
          () => {
            setLines([]);
            setReason("");
          },
        );
      }}
    >
      {state.message && (
        <Notice id="hizli-sonuc" ok={state.ok} focusKey={state}>
          {state.message}{" "}
          {state.ok && (
            <Link href="/hareketler#hareket-gecmisi" className="notice-link">
              Geçmişte göster
            </Link>
          )}
        </Notice>
      )}
      <fieldset className="mode-choice" disabled={pending}>
        <legend className="sr-only">İşlem türü</legend>
        {(Object.keys(modes) as Mode[]).map((value) => (
          <label key={value} className={`mode mode-${value}`}>
            <input
              type="radio"
              name="islem"
              value={value}
              checked={mode === value}
              onChange={() => setMode(value)}
            />
            <span>
              <strong>{modes[value].title}</strong>
              <span className="muted">{modes[value].help}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <div className="form-with-summary">
        <Card>
          <div className="form-section">
            <ProductPicker
              products={products}
              chosen={new Set(lines.map((line) => line.id))}
              onPick={pick}
              disabled={pending || lines.length >= MAX_LINES}
            />
          </div>
          {rows.length === 0 ? (
            <EmptyState
              icon="scan"
              title="Liste boş"
              description="Barkodu okutun ya da ürünü arayıp seçin. Eklediğiniz ürünler burada sıralanır."
            />
          ) : (
            <ul className="line-list" aria-label="Eklenen ürünler">
              {rows.map(({ product, quantity, amount, after }) => {
                const field = `adet-${product.id}`;
                const error =
                  state.lineErrors[product.id] ??
                  (quantity && !amount.ok
                    ? amount.message
                    : after < 0
                      ? `En fazla ${adet(product.stock)} çıkarılabilir.`
                      : undefined);
                return (
                  <li key={product.id}>
                    <div className="row-main">
                      <strong>{product.name}</strong>
                      <span className="muted">
                        <span className="sku">{product.sku}</span> · Stok{" "}
                        {product.stock.toLocaleString("tr-TR")} →{" "}
                        <strong className={after < 0 ? "stock-short" : ""}>
                          {after < 0 ? "yetersiz" : adet(after)}
                        </strong>
                      </span>
                      <LineError id={field}>{error}</LineError>
                    </div>
                    <div className="row-actions">
                      <QuantityInput
                        id={field}
                        label={`${product.name} adedi`}
                        value={quantity}
                        onChange={(value) => change(product.id, value)}
                        disabled={pending}
                        error={error}
                      />
                      <Button
                        variant="secondary"
                        aria-label={`${product.name} ürününü listeden çıkar`}
                        disabled={pending}
                        onClick={() =>
                          setLines((all) =>
                            all.filter((line) => line.id !== product.id),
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
        <Card className="sticky-card">
          <div className="section-heading">
            <h2>Özet</h2>
          </div>
          <div className="form-section">
            <dl className="summary-list">
              <div>
                <dt>İşlem</dt>
                <dd>{modes[mode].title}</dd>
              </div>
              <div>
                <dt>Ürün çeşidi</dt>
                <dd>{rows.length}</dd>
              </div>
              {mode === "out" && rows.length > 0 && (
                <div>
                  <dt>Satış fiyatıyla</dt>
                  <dd>{priced ? formatMoney(total) : "Eksik fiyat var"}</dd>
                </div>
              )}
              <div className="summary-total">
                <dt>Toplam</dt>
                <dd>{adet(items)}</dd>
              </div>
            </dl>
            <Field
              id="hizli-aciklama"
              label="Açıklama (isteğe bağlı)"
              help="Bütün satırlara yazılır. Örnek: Mağaza satışı."
            >
              {(control) => (
                <input
                  {...control}
                  autoComplete="off"
                  maxLength={REASON_MAX}
                  value={reason}
                  disabled={pending}
                  onChange={(event) => setReason(event.target.value)}
                />
              )}
            </Field>
            <Button type="submit" disabled={pending || rows.length === 0}>
              {pending
                ? "Kaydediliyor…"
                : mode === "in"
                  ? "Girişi kaydet"
                  : "Çıkışı kaydet"}
            </Button>
            <p className="muted">
              Hepsi birlikte kaydedilir. Bir ürün bile yetersizse hiçbiri
              kaydedilmez.
            </p>
          </div>
        </Card>
      </div>
    </form>
  );
}
