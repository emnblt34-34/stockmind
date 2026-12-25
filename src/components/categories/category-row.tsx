"use client";

import { useEffect, useRef, useState } from "react";
import type { CategoryState } from "@/app/(protected)/urunler/kategoriler/actions";
import { Button } from "@/components/ui/button";
import type { Category } from "@/lib/categories/data";
import { CATEGORY_NAME_MAX } from "@/lib/categories/name";

type Mode = "view" | "rename" | "delete";

export function CategoryRow({
  category: { id, name, productCount },
  state,
  action,
  pending,
}: {
  category: Category;
  state: CategoryState;
  action: (form: FormData) => void;
  pending: boolean;
}) {
  const [mode, setMode] = useState<Mode>("view");
  const row = useRef<HTMLLIElement>(null);
  const mine = state.id === id;
  const renameFailed = mine && state.intent === "rename" && !state.ok;

  // Close after success, and after a refused deletion; keep a failed rename open.
  useEffect(() => {
    if (state.id === id && (state.ok || state.intent === "delete"))
      setMode("view");
  }, [state, id]);

  function change(next: Mode) {
    const previous = mode;
    setMode(next);
    // The pressed button disappears; move focus to its counterpart.
    requestAnimationFrame(() =>
      row.current
        ?.querySelector<HTMLElement>(
          next === "view" ? `[data-open="${previous}"]` : "[data-first]",
        )
        ?.focus(),
    );
  }

  if (mode === "rename")
    return (
      <li ref={row}>
        <form action={action} className="inline-form" aria-busy={pending}>
          <input type="hidden" name="intent" value="rename" />
          <input type="hidden" name="id" value={id} />
          <div className="field">
            <label htmlFor={`ad-${id}`}>“{name}” için yeni ad</label>
            <input
              data-first
              id={`ad-${id}`}
              name="name"
              autoComplete="off"
              required
              maxLength={CATEGORY_NAME_MAX}
              defaultValue={renameFailed ? state.value : name}
              aria-invalid={renameFailed || undefined}
              aria-describedby={renameFailed ? "kategori-sonuc" : undefined}
              disabled={pending}
            />
          </div>
          <Button type="submit" disabled={pending}>
            {pending ? "Kaydediliyor…" : "Kaydet"}
          </Button>
          <Button
            variant="secondary"
            disabled={pending}
            onClick={() => change("view")}
          >
            Vazgeç
          </Button>
        </form>
      </li>
    );

  return (
    <li ref={row}>
      <div className="row-main">
        <strong>{name}</strong>
        <span className="muted" id={`urun-${id}`}>
          {productCount === 0
            ? "Bağlı ürün yok"
            : `${productCount} bağlı ürün · Silinemez`}
        </span>
      </div>
      {mode === "delete" ? (
        <form action={action} className="row-actions" aria-busy={pending}>
          <input type="hidden" name="intent" value="delete" />
          <input type="hidden" name="id" value={id} />
          <p id={`sil-${id}`}>Bu kategori kalıcı olarak silinsin mi?</p>
          <Button
            data-first
            variant="secondary"
            disabled={pending}
            aria-describedby={`sil-${id}`}
            onClick={() => change("view")}
          >
            Vazgeç
          </Button>
          <Button type="submit" variant="danger" disabled={pending}>
            {pending ? "Siliniyor…" : "Evet, sil"}
          </Button>
        </form>
      ) : (
        <div className="row-actions">
          <Button
            data-open="rename"
            variant="secondary"
            disabled={pending}
            aria-label={`${name} kategorisini düzenle`}
            onClick={() => change("rename")}
          >
            Düzenle
          </Button>
          <Button
            data-open="delete"
            variant="secondary"
            disabled={pending || productCount > 0}
            aria-label={`${name} kategorisini sil`}
            aria-describedby={`urun-${id}`}
            onClick={() => change("delete")}
          >
            Sil
          </Button>
        </div>
      )}
    </li>
  );
}
