"use client";

import { type ReactNode, useEffect, useRef } from "react";

/** Permanent result text. A new `focusKey` moves focus here so it is announced. */
export function Notice({
  id,
  ok,
  focusKey,
  children,
}: {
  id?: string;
  ok: boolean;
  focusKey?: unknown;
  children: ReactNode;
}) {
  const box = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (focusKey !== undefined) box.current?.focus();
  }, [focusKey]);
  return (
    <p
      ref={box}
      id={id}
      role="status"
      tabIndex={-1}
      className={`notice ${ok ? "notice-success" : "notice-error"}`}
    >
      {children}
    </p>
  );
}
