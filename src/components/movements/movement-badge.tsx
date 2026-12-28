import { Badge } from "@/components/ui/badge";
import {
  isAdjustment,
  type MovementType,
  movementTypes,
} from "@/lib/movements/input";

/** The type is always written; the colour only repeats it. */
export function MovementBadge({ type }: { type: MovementType }) {
  return (
    <Badge
      tone={
        isAdjustment(type)
          ? "warning"
          : type === "opening"
            ? "neutral"
            : type === "out"
              ? "info"
              : "success"
      }
    >
      {movementTypes[type]}
    </Badge>
  );
}
