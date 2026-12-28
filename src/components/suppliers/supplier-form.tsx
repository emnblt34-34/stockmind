"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import {
  removeSupplier,
  type SupplierState,
  saveSupplier,
} from "@/app/(protected)/tedarikciler/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import {
  NOTE_MAX,
  SUPPLIER_NAME_MAX,
  type SupplierField,
} from "@/lib/suppliers/input";

const initial: SupplierState = {
  ok: false,
  message: "",
  errors: {},
  values: null,
};
const empty = { name: "", contact: "", phone: "", email: "", note: "" };
const optional: {
  field: SupplierField;
  label: string;
  type?: string;
  max: number;
}[] = [
  { field: "contact", label: "Yetkili kişi", max: 150 },
  { field: "phone", label: "Telefon", type: "tel", max: 30 },
  { field: "email", label: "E-posta", type: "email", max: 254 },
];

export function SupplierForm({
  id = "",
  supplier = empty,
}: {
  id?: string;
  supplier?: Record<SupplierField, string>;
}) {
  const [state, action, pending] = useActionState(saveSupplier, initial);
  const form = useRef<HTMLFormElement>(null);
  const { errors } = state;
  const values = state.values ?? supplier;
  useEffect(() => {
    if (Object.keys(state.errors).length > 0)
      form.current?.querySelector<HTMLElement>("[aria-invalid]")?.focus();
  }, [state]);
  return (
    <form
      ref={form}
      action={action}
      noValidate
      aria-busy={pending}
      className="page-stack"
    >
      {state.message && (
        <Notice
          id="tedarikci-hata"
          ok={state.ok}
          focusKey={Object.keys(errors).length > 0 ? undefined : state}
        >
          {state.message}
        </Notice>
      )}
      <input type="hidden" name="id" value={id} />
      <Card>
        <div className="form-section">
          <Field id="tedarikci-ad" label="Firma adı" error={errors.name}>
            {(control) => (
              <input
                {...control}
                name="name"
                required
                autoComplete="off"
                maxLength={SUPPLIER_NAME_MAX}
                defaultValue={values.name}
                disabled={pending}
              />
            )}
          </Field>
          <div className="field-row">
            {optional.map(({ field, label, type = "text", max }) => (
              <Field
                key={field}
                id={`tedarikci-${field}`}
                label={`${label} (isteğe bağlı)`}
                error={errors[field]}
              >
                {(control) => (
                  <input
                    {...control}
                    name={field}
                    type={type}
                    autoComplete="off"
                    maxLength={max}
                    defaultValue={values[field]}
                    disabled={pending}
                  />
                )}
              </Field>
            ))}
          </div>
          <Field
            id="tedarikci-not"
            label="Not (isteğe bağlı)"
            help="Örnek: Salı ve cuma günleri dağıtım yapıyor."
            error={errors.note}
          >
            {(control) => (
              <input
                {...control}
                name="note"
                autoComplete="off"
                maxLength={NOTE_MAX}
                defaultValue={values.note}
                disabled={pending}
              />
            )}
          </Field>
        </div>
      </Card>
      <div className="form-actions">
        <Link href="/tedarikciler" className="button button-secondary">
          Vazgeç
        </Link>
        <Button type="submit" disabled={pending}>
          {pending ? "Kaydediliyor…" : "Kaydet"}
        </Button>
      </div>
    </form>
  );
}

export function DeleteSupplier({ id }: { id: string }) {
  const [state, action, pending] = useActionState(removeSupplier, {
    message: "",
  });
  // The keys below matter: without them the asking button would itself turn into
  // the submit button during its click, and delete without the second click.
  const [asked, setAsked] = useState(false);
  return (
    <Card>
      <div className="section-heading">
        <h2>Tedarikçiyi sil</h2>
      </div>
      <form action={action} className="form-section" aria-busy={pending}>
        {state.message && (
          <Notice id="tedarikci-silinmedi" ok={false} focusKey={state}>
            {state.message}
          </Notice>
        )}
        <p>
          Yalnız hiçbir ürüne ve siparişe bağlı olmayan tedarikçi silinebilir.
        </p>
        <input type="hidden" name="id" value={id} />
        <div className="form-actions actions-start">
          {asked ? (
            <>
              <Button
                key="evet"
                type="submit"
                variant="danger"
                disabled={pending}
              >
                Evet, sil
              </Button>
              <Button
                variant="secondary"
                disabled={pending}
                onClick={() => setAsked(false)}
              >
                Vazgeç
              </Button>
            </>
          ) : (
            <Button
              key="sor"
              variant="secondary"
              onClick={() => setAsked(true)}
            >
              Tedarikçiyi sil
            </Button>
          )}
        </div>
      </form>
    </Card>
  );
}
