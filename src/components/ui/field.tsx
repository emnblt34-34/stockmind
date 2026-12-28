import type { ReactNode } from "react";
import { Icon } from "@/components/ui/icon";

type ControlProps = {
  id: string;
  "aria-describedby": string | undefined;
  "aria-invalid": true | undefined;
};

/** Label, help text and error wired to one input or select. */
export function Field({
  id,
  label,
  help,
  error,
  children,
}: {
  id: string;
  label: string;
  help?: string;
  error?: string;
  children: (control: ControlProps) => ReactNode;
}) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children({
        id,
        "aria-describedby":
          [error && `${id}-hata`, help && `${id}-yardim`]
            .filter(Boolean)
            .join(" ") || undefined,
        "aria-invalid": error ? true : undefined,
      })}
      {error && (
        <p id={`${id}-hata`} className="field-error">
          <Icon name="info" />
          <span>{error}</span>
        </p>
      )}
      {help && (
        <p id={`${id}-yardim`} className="muted">
          {help}
        </p>
      )}
    </div>
  );
}
