"use client";

import { useActionState, useEffect, useRef } from "react";
import {
  type CategoryState,
  changeCategory,
} from "@/app/(protected)/urunler/kategoriler/actions";
import { CategoryRow } from "@/components/categories/category-row";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import type { Category } from "@/lib/categories/data";
import { CATEGORY_NAME_MAX } from "@/lib/categories/name";

const initial: CategoryState = {
  ok: false,
  message: "",
  intent: "",
  id: "",
  value: "",
};

export function CategoryManager({ categories }: { categories: Category[] }) {
  // One action for the whole page: a pending change locks every other form.
  const [state, action, pending] = useActionState(changeCategory, initial);
  const notice = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (state.message) notice.current?.focus();
  }, [state]);
  const createFailed = state.intent === "create" && !state.ok;

  return (
    <>
      {state.message && (
        <p
          ref={notice}
          id="kategori-sonuc"
          role="status"
          tabIndex={-1}
          className={`notice ${state.ok ? "notice-success" : "notice-error"}`}
        >
          {state.message}
        </p>
      )}
      <Card>
        <form action={action} className="inline-form" aria-busy={pending}>
          <input type="hidden" name="intent" value="create" />
          <div className="field">
            <label htmlFor="yeni-kategori">Yeni kategori adı</label>
            <input
              id="yeni-kategori"
              name="name"
              autoComplete="off"
              required
              maxLength={CATEGORY_NAME_MAX}
              defaultValue={createFailed ? state.value : ""}
              aria-invalid={createFailed || undefined}
              aria-describedby={
                createFailed
                  ? "yeni-kategori-yardim kategori-sonuc"
                  : "yeni-kategori-yardim"
              }
              disabled={pending}
            />
            <p id="yeni-kategori-yardim" className="muted">
              Örnek: Kablo ve Bağlantı. En fazla {CATEGORY_NAME_MAX} karakter.
            </p>
          </div>
          <Button type="submit" disabled={pending}>
            {pending ? "Kaydediliyor…" : "Kategori ekle"}
          </Button>
        </form>
      </Card>
      <Card>
        <div className="section-heading">
          <h2>Kategori listesi</h2>
          <span className="muted">{categories.length} kategori</span>
        </div>
        {categories.length === 0 ? (
          <EmptyState
            title="Henüz kategori yok"
            description="İlk kategorinizi yukarıdaki alandan ekleyin."
          />
        ) : (
          <ul className="row-list">
            {categories.map((category) => (
              <CategoryRow
                key={category.id}
                category={category}
                state={state}
                action={action}
                pending={pending}
              />
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
