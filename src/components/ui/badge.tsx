import type { ReactNode } from "react";

export function Badge({
  children,
  tone = "success",
}: {
  children: ReactNode;
  tone?: "success" | "neutral";
}) {
  return (
    <span className={tone === "neutral" ? "badge badge-neutral" : "badge"}>
      {children}
    </span>
  );
}
