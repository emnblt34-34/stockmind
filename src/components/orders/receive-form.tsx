"use client";

import { useState } from "react";
import { receive } from "@/app/(protected)/siparisler/actions";
import { LineError, QuantityInput } from "@/components/batches/line-parts";
import { useSubmit } from "@/components/batches/use-submit";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { adet } from "@/lib/movements/input";
import type { OrderLine } from "@/lib/orders/data";
import { parseWholeNumber } from "@/lib/validation/whole-number";

/** Stays mounted after the last delivery, so that its result can be read. */
export function ReceiveForm({
  orderId,
  open,
  items,
  requestId,
}: {
  orderId: string;
  open: boolean;
  items: OrderLine[];
  requestId: string;
}) {
  const [arrived, setArrived] = useState<Record<string, string>>({});
  const { state, pending, submit } = useSubmit(receive, requestId);
  const waiting = items.filter((item) => item.received < item.quantity);
  const lines = waiting
    .map((item) => ({
      productId: item.productId,
      quantity: arrived[item.productId] ?? "",
    }))
    // 0 means that nothing of it came this time.
    .filter(({ quantity }) => !/^\s*0*\s*$/.test(quantity));
  if (!open && !state.message) return null;

  return (
    <>
      {state.message && (
        <Notice id="teslim-sonuc" ok={state.ok} focusKey={state}>
          {state.message}
        </Notice>
      )}
      {open && waiting.length > 0 && (
        <Card>
          <div className="section-heading">
            <h2>Teslim al</h2>
            <Button
              variant="secondary"
              disabled={pending}
              onClick={() =>
                setArrived(
                  Object.fromEntries(
                    waiting.map((item) => [
                      item.productId,
                      String(item.quantity - item.received),
                    ]),
                  ),
                )
              }
            >
              Hepsi geldi
            </Button>
            <p className="muted basis-full">
              Gelen adetleri yazın. Kaydettiğinizde stok aynı anda artar. Eksik
              gelen ürün için sipariş açık kalır.
            </p>
          </div>
          <form
            aria-busy={pending}
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              submit({ orderId, lines }, () => setArrived({}));
            }}
          >
            <ul className="line-list">
              {waiting.map((item) => {
                const field = `gelen-${item.productId}`;
                const value = arrived[item.productId] ?? "";
                const amount = parseWholeNumber(value);
                const left = item.quantity - item.received;
                const error =
                  state.lineErrors[item.productId] ??
                  (value && !amount.ok
                    ? amount.message
                    : amount.ok && amount.value > left
                      ? `Siparişte kalan ${adet(left)}. Fazlasını “Hızlı işlem”den ayrıca girin.`
                      : undefined);
                return (
                  <li key={item.productId}>
                    <div className="row-main">
                      <strong>{item.name}</strong>
                      <span className="muted">
                        <span className="sku">{item.sku}</span> · Beklenen{" "}
                        {adet(left)}
                        {item.shelf && ` · Raf ${item.shelf}`}
                      </span>
                      <LineError id={field}>{error}</LineError>
                    </div>
                    <QuantityInput
                      id={field}
                      label={`${item.name}: gelen adet`}
                      value={value}
                      minimum={0}
                      onChange={(quantity) =>
                        setArrived((all) => ({
                          ...all,
                          [item.productId]: quantity,
                        }))
                      }
                      disabled={pending}
                      error={error}
                    />
                  </li>
                );
              })}
            </ul>
            <div className="form-actions card-actions">
              <Button type="submit" disabled={pending || lines.length === 0}>
                {pending ? "Kaydediliyor…" : "Gelenleri stoğa ekle"}
              </Button>
            </div>
          </form>
        </Card>
      )}
    </>
  );
}
