"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import {
  type ProductState,
  saveProduct,
} from "@/app/(protected)/urunler/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import type { CategoryOption, SupplierOption } from "@/lib/products/data";
import {
  BARCODE_MAX,
  PRODUCT_NAME_MAX,
  type ProductField,
  productFields,
  SHELF_MAX,
  SKU_MAX,
} from "@/lib/products/input";

const initial: ProductState = {
  ok: false,
  message: "",
  errors: {},
  values: null,
};
const empty = Object.fromEntries(
  productFields.map((field) => [field, ""]),
) as Record<ProductField, string>;
const numbers: { field: ProductField; label: string; help: string }[] = [
  {
    field: "minimumStock",
    label: "Minimum stok (adet)",
    help: "Stok bu adede eşit veya altındaysa kritik sayılır.",
  },
  {
    field: "leadTimeDays",
    label: "Tedarik süresi (gün)",
    help: "Siparişin elinize ulaşması için geçen gün.",
  },
  {
    field: "safetyDays",
    label: "Güvenlik süresi (gün)",
    help: "Gecikmeye karşı eklenen gün payı.",
  },
];
const extras: {
  field: ProductField;
  label: string;
  help: string;
  max: number;
  decimal?: boolean;
}[] = [
  {
    field: "purchasePrice",
    label: "Alış fiyatı (₺)",
    help: "Örnek: 149,90. Stok değeri bununla hesaplanır.",
    max: 14,
    decimal: true,
  },
  {
    field: "salePrice",
    label: "Satış fiyatı (₺)",
    help: "Hızlı satışta toplam tutarı gösterir.",
    max: 14,
    decimal: true,
  },
  {
    field: "barcode",
    label: "Barkod",
    help: "Kutuyu seçip barkodu okutabilirsiniz.",
    max: BARCODE_MAX,
  },
  {
    field: "shelf",
    label: "Raf yeri",
    help: "Örnek: A-3. Sayımda ürünü bulmayı kolaylaştırır.",
    max: SHELF_MAX,
  },
];

export function ProductForm({
  id = "",
  product = empty,
  categories,
  suppliers,
}: {
  id?: string;
  product?: Record<ProductField, string>;
  categories: CategoryOption[];
  suppliers: SupplierOption[];
}) {
  const [state, action, pending] = useActionState(saveProduct, initial);
  const form = useRef<HTMLFormElement>(null);
  const { errors } = state;
  const invalid = Object.keys(errors).length > 0;
  const values = state.values ?? product;

  useEffect(() => {
    if (Object.keys(state.errors).length > 0)
      form.current?.querySelector<HTMLElement>("[aria-invalid]")?.focus();
  }, [state]);

  return (
    <form
      ref={form}
      action={action}
      // Server messages are shown beside each field, always in Turkish.
      noValidate
      aria-busy={pending}
      className="page-stack"
    >
      {state.message && (
        <Notice
          id="urun-sonuc"
          ok={state.ok}
          focusKey={invalid ? undefined : state}
        >
          {state.message}
        </Notice>
      )}
      <input type="hidden" name="id" value={id} />
      <Card>
        <div className="section-heading">
          <h2>Temel ürün bilgileri</h2>
          <span className="muted">Tüm alanlar zorunludur</span>
        </div>
        <div className="form-section">
          <Field
            id="urun-ad"
            label="Ürün adı"
            help={`Örnek: Kablosuz Mouse. En fazla ${PRODUCT_NAME_MAX} karakter.`}
            error={errors.name}
          >
            {(control) => (
              <input
                {...control}
                name="name"
                autoComplete="off"
                required
                maxLength={PRODUCT_NAME_MAX}
                defaultValue={values.name}
                disabled={pending}
              />
            )}
          </Field>
          <div className="field-row">
            <Field
              id="urun-sku"
              label="Ürün kodu (SKU)"
              help="Örnek: SM-1001. Küçük harfler büyük harfe çevrilir; her kod tek ürüne aittir."
              error={errors.sku}
            >
              {(control) => (
                <input
                  {...control}
                  name="sku"
                  className="sku"
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  required
                  maxLength={SKU_MAX}
                  defaultValue={values.sku}
                  disabled={pending}
                />
              )}
            </Field>
            <Field
              id="urun-kategori"
              label="Kategori"
              help="Listede yoksa önce Kategoriler sayfasından ekleyin."
              error={errors.categoryId}
            >
              {(control) => (
                <select
                  // React applies a select's defaultValue only on mount, and
                  // the form resets after every action.
                  key={values.categoryId}
                  {...control}
                  name="categoryId"
                  required
                  defaultValue={values.categoryId}
                  disabled={pending}
                >
                  <option value="">Kategori seçin</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              )}
            </Field>
          </div>
        </div>
      </Card>
      <Card>
        <div className="section-heading">
          <h2>Stok ve tedarik eşikleri</h2>
          <span className="muted">0 veya pozitif tam sayı</span>
        </div>
        <div className="form-section field-row">
          {numbers.map(({ field, label, help }) => (
            <Field
              key={field}
              id={`urun-${field}`}
              label={label}
              help={help}
              error={errors[field]}
            >
              {(control) => (
                <input
                  {...control}
                  name={field}
                  inputMode="numeric"
                  autoComplete="off"
                  required
                  defaultValue={values[field]}
                  disabled={pending}
                />
              )}
            </Field>
          ))}
        </div>
      </Card>
      <Card>
        <div className="section-heading">
          <h2>Ek bilgiler</h2>
          <span className="muted">İsteğe bağlı; sonra da yazabilirsiniz</span>
        </div>
        <div className="form-section field-row">
          {extras.map(({ field, label, help, max, decimal }) => (
            <Field
              key={field}
              id={`urun-${field}`}
              label={label}
              help={help}
              error={errors[field]}
            >
              {(control) => (
                <input
                  {...control}
                  name={field}
                  inputMode={decimal ? "decimal" : undefined}
                  autoComplete="off"
                  maxLength={max}
                  defaultValue={values[field]}
                  disabled={pending}
                  onKeyDown={(event) => {
                    // A scanner ends with Enter; the form is not finished yet.
                    if (field === "barcode" && event.key === "Enter")
                      event.preventDefault();
                  }}
                />
              )}
            </Field>
          ))}
          <Field
            id="urun-tedarikci"
            label="Tedarikçi"
            help={
              suppliers.length > 0
                ? "Sipariş önerileri tedarikçiye göre ayrılır."
                : "Önce Tedarikçiler sayfasından ekleyin."
            }
            error={errors.supplierId}
          >
            {(control) => (
              <select
                key={values.supplierId}
                {...control}
                name="supplierId"
                defaultValue={values.supplierId}
                disabled={pending}
              >
                <option value="">Belirtilmedi</option>
                {suppliers.map((supplier) => (
                  <option key={supplier.id} value={supplier.id}>
                    {supplier.name}
                  </option>
                ))}
              </select>
            )}
          </Field>
        </div>
      </Card>
      <div className="form-actions">
        <Link href="/urunler" className="button button-secondary">
          Vazgeç
        </Link>
        <Button type="submit" disabled={pending}>
          {pending ? "Kaydediliyor…" : id ? "Değişiklikleri kaydet" : "Kaydet"}
        </Button>
      </div>
    </form>
  );
}
