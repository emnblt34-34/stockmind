import type { ReactNode } from "react";

export type BadgeTone = "success" | "neutral" | "info" | "warning" | "danger";

export function Badge({
  children,
  tone = "success",
}: {
  children: ReactNode;
  tone?: BadgeTone;
}) {
  return (
    <span className={tone === "success" ? "badge" : `badge badge-${tone}`}>
      {children}
    </span>
  );
}

export function StatusBadge({
  status,
}: {
  status: { tone: BadgeTone; label: string };
}) {
  return <Badge tone={status.tone}>{status.label}</Badge>;
}
