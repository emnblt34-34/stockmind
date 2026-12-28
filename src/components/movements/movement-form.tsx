"use client";

import { unstable_rethrow } from "next/navigation";
import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  type MovementState,
  saveMovement,
} from "@/app/(protected)/hareketler/actions";
import { MovementBadge } from "@/components/movements/movement-badge";
import { ProductOptions } from "@/components/movements/product-options";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { Notice } from "@/components/ui/notice";
import type { MovementProduct } from "@/lib/movements/data";
import {
  adet,
  isAdjustment,
  type MovementType,
  movementSigns,
  movementTypes,
  REASON_MAX,
  signedAdet,
  UNKNOWN_RESULT,
} from "@/lib/movements/input";
import { parseWholeNumber } from "@/lib/validation/whole-number";

export function MovementForm({
  products,
  productId: initialProduct = "",
  requestId,
}: {
  /** All of them, shared with the filter below; archived ones are not offered. */
  products: MovementProduct[];
  productId?: string;
  requestId: string;
}) {
  const [productId, setProductId] = useState(initialProduct);
  const [type, setType] = useState<MovementType | "">("");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");
  const [state, dispatch, pending] = useActionState(
    async (previous: MovementState, form: FormData) => {
      let next: MovementState;
      try {
        next = await saveMovement(previous, form);
      } catch (error) {
        // Redirects to the login page also arrive here as errors.
        unstable_rethrow(error);
        // The answer was lost, not necessarily the movement: keep the same id.
        next = { ...previous, ok: false, message: UNKNOWN_RESULT, errors: {} };
      }
      if (next.ok) {
        setType("");
        setQuantity("");
        setReason("");
      }
      return next;
    },
    { ok: false, message: "", errors: {}, requestId },
  );
  const form = useRef<HTMLFormElement>(null);
  const { errors } = state;
  const invalid = Object.keys(errors).length > 0;

  useEffect(() => {
    if (Object.keys(state.errors).length > 0)
      form.current?.querySelector<HTMLElement>("[aria-invalid]")?.focus();
  }, [state]);

  const product = products.find(
    (item) => item.id === productId && !item.archived,
  );
  const amount = parseWholeNumber(quantity, 1);
  const issue = type !== "" && movementSigns[type] < 0;
  const adjustment = isAdjustment(type);
  const estimate =
    product && type && amount.ok
      ? product.currentStock + movementSigns[type] * amount.value
      : undefined;
  // Only a preview: the server decides with the stock at the moment of saving.
  const short = estimate !== undefined && estimate < 0;

  return (
    <form
      ref={form}
      action={dispatch}
      // Submitting here keeps React from resetting the fields after a refusal.
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => dispatch(data));
      }}
      // Server messages are shown beside each field, always in Turkish.
      noValidate
      aria-busy={pending}
      className="page-stack"
    >
      {state.message && (
        <Notice
          id="hareket-sonuc"
          ok={state.ok}
          focusKey={invalid ? undefined : state}
        >
          {state.message}
        </Notice>
      )}
      <input type="hidden" name="requestId" value={state.requestId} />
      <div className="form-with-summary">
        <Card>
          <div className="section-heading">
            <h2>Yeni stok hareketi</h2>
            <span className="muted">Kayıt sonradan değiştirilemez</span>
          </div>
          <div className="form-section">
            <Field
              id="hareket-urun"
              label="Ürün"
              help="Arşivdeki ürünler listede yer almaz."
              error={errors.productId}
            >
              {(control) => (
                <select
                  {...control}
                  name="productId"
                  required
                  value={productId}
                  onChange={(event) => setProductId(event.target.value)}
                  disabled={pending}
                >
                  <option value="">Ürün seçin</option>
                  <ProductOptions products={products} archived={false} />
                </select>
              )}
            </Field>
            <div className="field-row">
              <Field
                id="hareket-tur"
                label="Hareket türü"
                help={
                  adjustment
                    ? "Sayım ile kayıtlı stok farklıysa kullanın. Tüketim sayılmaz."
                    : product?.hasMovements
                      ? "Bu ürünün hareketi olduğu için açılış stoğu girilemez."
                      : "Açılış stoğu, ürünün ilk hareketidir: takibe başlarken eldeki adet."
                }
                error={errors.type}
              >
                {(control) => (
                  <select
                    {...control}
                    name="type"
                    required
                    value={type}
                    onChange={(event) =>
                      setType(event.target.value as MovementType | "")
                    }
                    disabled={pending}
                  >
                    <option value="">Tür seçin</option>
                    {Object.entries(movementTypes).map(([value, label]) => (
                      <option
                        key={value}
                        value={value}
                        disabled={value === "opening" && product?.hasMovements}
                      >
                        {label}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
              <Field
                id="hareket-miktar"
                label="Miktar (adet)"
                help={
                  adjustment
                    ? "Sayılan adedi değil, farkı yazın. Örnek: kayıtta 13, sayımda 11 ise 2."
                    : "1 veya daha büyük tam sayı."
                }
                error={errors.quantity}
              >
                {(control) => (
                  <input
                    {...control}
                    name="quantity"
                    inputMode="numeric"
                    autoComplete="off"
                    required
                    value={quantity}
                    onChange={(event) => setQuantity(event.target.value)}
                    disabled={pending}
                  />
                )}
              </Field>
            </div>
            <Field
              id="hareket-aciklama"
              label={
                adjustment
                  ? "Düzeltme gerekçesi (zorunlu)"
                  : "Açıklama (isteğe bağlı)"
              }
              help={`Örnek: ${adjustment ? "Sayım farkı" : issue ? "Mağazaya sevk" : "Tedarikçi teslimatı"}. En fazla ${REASON_MAX} karakter.`}
              // An empty explanation stops being wrong with another type.
              error={adjustment || reason.trim() ? errors.reason : undefined}
            >
              {(control) => (
                <input
                  {...control}
                  name="reason"
                  autoComplete="off"
                  maxLength={REASON_MAX}
                  required={adjustment}
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  disabled={pending}
                />
              )}
            </Field>
          </div>
        </Card>
        <Card>
          <div className="section-heading">
            <h2>İşlem önizlemesi</h2>
            {type && <MovementBadge type={type} />}
          </div>
          <div className="form-section">
            <dl className="summary-list">
              <div>
                <dt>Mevcut stok</dt>
                <dd>{product ? adet(product.currentStock) : "—"}</dd>
              </div>
              <div>
                <dt>
                  {type
                    ? issue
                      ? "Çıkarılacak miktar"
                      : "Eklenecek miktar"
                    : "Miktar"}
                </dt>
                <dd className={issue ? "stock-out" : "stock-in"}>
                  {type && amount.ok ? signedAdet(type, amount.value) : "—"}
                </dd>
              </div>
              <div className="summary-total">
                <dt>Tahmini yeni stok</dt>
                <dd className={short ? "stock-short" : undefined}>
                  {short
                    ? "Yetersiz stok"
                    : estimate === undefined
                      ? "—"
                      : adet(estimate)}
                </dd>
              </div>
            </dl>
            {short && product && (
              <p className="field-error">
                <Icon name="info" />
                <span>
                  {product.currentStock > 0
                    ? `Bu üründen en fazla ${adet(product.currentStock)} çıkış yapılabilir.`
                    : "Bu ürünün stoğu 0 adet; çıkış yapılamaz."}
                </span>
              </p>
            )}
            <p className="muted">
              Kesin sonuç kayıt anındaki stokla hesaplanır ve kayıttan sonra
              gösterilir.
            </p>
          </div>
        </Card>
        {/* After the preview, so that a narrow screen shows the effect first. */}
        <div className="form-actions">
          <Button type="submit" disabled={pending}>
            {pending ? "Kaydediliyor…" : "Hareketi kaydet"}
          </Button>
        </div>
      </div>
    </form>
  );
}
