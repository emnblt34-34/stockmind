"use client";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { parseWholeNumber } from "@/lib/validation/whole-number";

/** A number with one-item steps; typing any number stays possible. */
export function QuantityInput({
  id,
  label,
  value,
  onChange,
  disabled,
  error,
  minimum = 1,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  error?: string;
  minimum?: 0 | 1;
}) {
  const step = (change: number) => {
    const current = parseWholeNumber(value);
    onChange(
      String(Math.max(minimum, (current.ok ? current.value : 0) + change)),
    );
  };
  return (
    <div className="quantity">
      <Button
        variant="secondary"
        aria-label={`${label}: bir azalt`}
        disabled={disabled}
        onClick={() => step(-1)}
      >
        −
      </Button>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <input
        id={id}
        inputMode="numeric"
        autoComplete="off"
        maxLength={12}
        value={value}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-hata` : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
      <Button
        variant="secondary"
        aria-label={`${label}: bir artır`}
        disabled={disabled}
        onClick={() => step(1)}
      >
        +
      </Button>
    </div>
  );
}

export function LineError({ id, children }: { id: string; children?: string }) {
  if (!children) return null;
  return (
    <p id={`${id}-hata`} className="field-error">
      <Icon name="info" />
      <span>{children}</span>
    </p>
  );
}
