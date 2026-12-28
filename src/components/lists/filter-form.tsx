import Form from "next/form";
import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

/** Filters live in the address, so they survive a reload and the back button. */
export function FilterForm({
  label,
  path,
  hash,
  values,
  children,
}: {
  label: string;
  path: string;
  hash: string;
  values: Record<string, string>;
  children: ReactNode;
}) {
  return (
    <Form
      // The fields keep what was typed, so other filters need a new form.
      key={JSON.stringify(values)}
      action={path + hash}
      prefetch={false}
      role="search"
      aria-label={label}
      className="filter-form"
    >
      <div className="field-row">{children}</div>
      <div className="form-actions">
        {Object.values(values).some(Boolean) && (
          <Link
            href={path + hash}
            prefetch={false}
            className="button button-secondary"
          >
            Filtreleri temizle
          </Link>
        )}
        <Button type="submit">Filtrele</Button>
      </div>
    </Form>
  );
}
