import { Icon, type IconName } from "@/components/ui/icon";

export function EmptyState({
  title,
  description,
  icon = "box",
}: {
  title: string;
  description: string;
  icon?: IconName;
}) {
  return (
    <div className="empty-state">
      <span className="empty-icon">
        <Icon name={icon} />
      </span>
      <h2>{title}</h2>
      <p>{description}</p>
    </div>
  );
}
