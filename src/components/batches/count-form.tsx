"use client";

import { useState } from "react";
import { saveCount } from "@/app/(protected)/hizli-islem/actions";
import { LineError } from "@/components/batches/line-parts";
import { useSubmit } from "@/components/batches/use-submit";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { MAX_LINES } from "@/lib/batches/input";
import { findByText } from "@/lib/lists/search";
import { adet } from "@/lib/movements/input";
import type { CategoryOption, PickerProduct } from "@/lib/products/data";
import { parseWholeNumber } from "@/lib/validation/whole-number";

const SHOWN = 50;

export function CountForm({
  products,
  categories,
  requestId,
}: {
  products: PickerProduct[];
  categories: CategoryOption[];
  requestId: string;
}) {
  const [text, setText] = useState("");
  const [categoryId, setCategoryId] = useState("");
  // The stock that was on the screen when the count was typed. If it changes
  // before saving, the server refuses instead of writing a wrong difference.
  const [counts, setCounts] = useState<
    Record<string, { counted: string; expected: number }>
  >({});
  const [note, setNote] = useState("");
  const { state, pending, submit } = useSubmit(saveCount, requestId);

  const found = (text.trim() ? findByText(products, text) : products).filter(
    (product) => !categoryId || product.categoryId === categoryId,
  );
  const typed = Object.entries(counts).filter(([, { counted }]) =>
    counted.trim(),
  );
  let missing = 0;
  let extra = 0;
  for (const [, { counted, expected }] of typed) {
    const amount = parseWholeNumber(counted);
    if (!amount.ok) continue;
    missing += Math.max(0, expected - amount.value);
    extra += Math.max(0, amount.value - expected);
  }
  // A refused row must be visible even when the search hides it.
  const refused = products.filter(
    ({ id }) => state.lineErrors[id] && !found.some((item) => item.id === id),
  );
  const shown = [...refused, ...found.slice(0, SHOWN)];

  return (
    <form
      className="page-stack"
      aria-busy={pending}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        submit(
          {
            reason: note,
            lines: typed.map(([productId, { counted, expected }]) => ({
              productId,
              counted,
              expected,
            })),
          },
          () => {
            setCounts({});
            setNote("");
          },
        );
      }}
    >
      {state.message && (
        <Notice id="sayim-sonuc" ok={state.ok} focusKey={state}>
          {state.message}
        </Notice>
      )}
      <div className="form-with-summary">
        <Card>
          <div className="section-heading">
            <h2>Sayılacak ürünler</h2>
            <p className="muted basis-full">
              Yalnız saydığınız satırlara yazın. Boş bırakılan ürün değişmez;
              raf boşsa 0 yazın.
            </p>
          </div>
          <div className="form-section field-row">
            <Field id="sayim-ara" label="Ürün ara">
              {(control) => (
                <input
                  {...control}
                  type="search"
                  autoComplete="off"
                  placeholder="Ad, kod veya barkod"
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  onKeyDown={(event) => {
                    // A scanner ends with Enter, which must not save the count.
                    if (event.key === "Enter") event.preventDefault();
                  }}
                />
              )}
            </Field>
            <Field id="sayim-kategori" label="Kategori">
              {(control) => (
                <select
                  {...control}
                  value={categoryId}
                  onChange={(event) => setCategoryId(event.target.value)}
                >
                  <option value="">Tüm kategoriler</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              )}
            </Field>
          </div>
          {shown.length === 0 ? (
            <p className="list-message muted">Eşleşen ürün yok.</p>
          ) : (
            <ul className="line-list" aria-label="Sayım listesi">
              {shown.map((product) => {
                const entry = counts[product.id];
                const amount = parseWholeNumber(entry?.counted);
                const field = `sayim-${product.id}`;
                const error =
                  state.lineErrors[product.id] ??
                  (entry?.counted.trim() && !amount.ok
                    ? amount.message
                    : undefined);
                const difference = amount.ok
                  ? amount.value - (entry?.expected ?? product.stock)
                  : null;
                return (
                  <li key={product.id}>
                    <div className="row-main">
                      <strong>{product.name}</strong>
                      <span className="muted">
                        <span className="sku">{product.sku}</span>
                        {product.shelf && ` · Raf ${product.shelf}`} · Kayıtta{" "}
                        {adet(product.stock)}
                      </span>
                      <LineError id={field}>{error}</LineError>
                    </div>
                    <div className="row-actions">
                      <span className="count-difference">
                        {difference === null
                          ? ""
                          : difference === 0
                            ? "Aynı"
                            : difference > 0
                              ? `${adet(difference)} fazla`
                              : `${adet(-difference)} eksik`}
                      </span>
                      <div className="count-field">
                        <label htmlFor={field}>
                          Sayılan
                          <span className="sr-only">: {product.name}</span>
                        </label>
                        <input
                          id={field}
                          inputMode="numeric"
                          autoComplete="off"
                          maxLength={12}
                          value={entry?.counted ?? ""}
                          disabled={pending}
                          aria-invalid={error ? true : undefined}
                          aria-describedby={error ? `${field}-hata` : undefined}
                          onChange={(event) => {
                            const counted = event.target.value;
                            setCounts((all) => ({
                              ...all,
                              [product.id]: {
                                counted,
                                expected: product.stock,
                              },
                            }));
                          }}
                        />
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          {found.length > SHOWN && (
            <p className="list-message muted">
              {found.length.toLocaleString("tr-TR")} üründen ilk {SHOWN} tanesi
              gösteriliyor. Diğerleri için arayın veya kategori seçin;
              yazdığınız sayılar kaybolmaz.
            </p>
          )}
        </Card>
        <Card className="sticky-card">
          <div className="section-heading">
            <h2>Sayım özeti</h2>
          </div>
          <div className="form-section">
            <dl className="summary-list">
              <div>
                <dt>Sayılan ürün</dt>
                <dd>{typed.length}</dd>
              </div>
              <div>
                <dt>Eksik</dt>
                <dd>{adet(missing)}</dd>
              </div>
              <div>
                <dt>Fazla</dt>
                <dd>{adet(extra)}</dd>
              </div>
            </dl>
            <Field
              id="sayim-not"
              label="Sayım notu (isteğe bağlı)"
              help="Örnek: Aralık sonu sayımı."
            >
              {(control) => (
                <input
                  {...control}
                  autoComplete="off"
                  maxLength={200}
                  value={note}
                  disabled={pending}
                  onChange={(event) => setNote(event.target.value)}
                />
              )}
            </Field>
            <Button
              type="submit"
              disabled={
                pending || typed.length === 0 || typed.length > MAX_LINES
              }
            >
              {pending ? "Kaydediliyor…" : "Sayımı kaydet"}
            </Button>
            {typed.length > MAX_LINES && (
              <p className="field-error">
                Bir sayımda en fazla {MAX_LINES} ürün olabilir.
              </p>
            )}
            <p className="muted">
              Farklar düzeltme hareketi olarak yazılır. Satış sayılmaz, günlük
              ortalamayı değiştirmez.
            </p>
          </div>
        </Card>
      </div>
    </form>
  );
}
