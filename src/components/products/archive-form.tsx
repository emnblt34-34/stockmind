"use client";

import { useActionState } from "react";
import {
  type ArchiveState,
  archiveProduct,
} from "@/app/(protected)/urunler/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";

const initial: ArchiveState = { ok: false, message: "" };

// Archiving is reversible and loses nothing, so it needs no confirmation step.
export function ArchiveForm({
  id,
  archivedOn,
}: {
  id: string;
  archivedOn: string | null;
}) {
  const [state, action, pending] = useActionState(archiveProduct, initial);
  return (
    <Card>
      <div className="section-heading">
        <h2>{archivedOn ? "Arşivdeki ürün" : "Ürünü arşivle"}</h2>
        {archivedOn && <span className="muted">Arşivlenme: {archivedOn}</span>}
      </div>
      <form action={action} className="form-section" aria-busy={pending}>
        {state.message && (
          <Notice id="arsiv-sonuc" ok={state.ok} focusKey={state}>
            {state.message}
          </Notice>
        )}
        <p id="arsiv-aciklama">
          {archivedOn
            ? "Bu ürüne yeni stok hareketi eklenemez. Yeniden kullanmak için arşivden çıkarın."
            : "Artık kullanmadığınız ürünü arşivleyin. Ürün silinmez; stok miktarı ve geçmiş hareketleri korunur, yeni stok hareketi eklenemez."}
        </p>
        <input type="hidden" name="id" value={id} />
        <input
          type="hidden"
          name="intent"
          value={archivedOn ? "restore" : "archive"}
        />
        <div>
          <Button
            type="submit"
            variant="secondary"
            disabled={pending}
            aria-describedby="arsiv-aciklama"
          >
            {pending
              ? "Kaydediliyor…"
              : archivedOn
                ? "Arşivden çıkar"
                : "Arşivle"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
