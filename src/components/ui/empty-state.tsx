import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/ui/icon";

export function EmptyState({
  title,
  description,
  icon = "box",
  children,
}: {
  title: string;
  description: string;
  icon?: IconName;
  /** The next step, as a link or a button. */
  children?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <span className="empty-icon">
        <Icon name={icon} />
      </span>
      <h2>{title}</h2>
      <p>{description}</p>
      {children}
    </div>
  );
}
