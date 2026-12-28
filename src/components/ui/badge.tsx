import type { ReactNode } from "react";

export function Badge({
  children,
  tone = "success",
}: {
  children: ReactNode;
  tone?: "success" | "neutral" | "info" | "warning" | "danger";
}) {
  return (
    <span className={tone === "success" ? "badge" : `badge badge-${tone}`}>
      {children}
    </span>
  );
}
