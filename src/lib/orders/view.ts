import type { BadgeTone } from "../../components/ui/badge";

export const orderStatuses = {
  draft: "Taslak",
  ordered: "Yolda",
  received: "Teslim alındı",
  cancelled: "İptal edildi",
};
export type OrderStatus = keyof typeof orderStatuses;
export const isOrderStatus = (value: string): value is OrderStatus =>
  Object.hasOwn(orderStatuses, value);

export type OrderFigures = {
  status: OrderStatus;
  quantity: number;
  received: number;
  /** YYYY-MM-DD */
  expectedOn: string | null;
};

/** Days in this form sort like dates. The expected day itself is not late. */
export const isLate = (order: OrderFigures, today: string) =>
  order.status === "ordered" &&
  order.expectedOn !== null &&
  order.expectedOn < today;

export function describeOrder(
  order: OrderFigures,
  today: string,
): { tone: BadgeTone; label: string } {
  if (isLate(order, today)) return { tone: "danger", label: "Gecikti" };
  if (order.status === "ordered")
    return order.received > 0
      ? { tone: "warning", label: "Kısmen geldi" }
      : { tone: "info", label: orderStatuses.ordered };
  if (order.status === "cancelled" && order.received > 0)
    return { tone: "neutral", label: "Kalanı iptal" };
  return {
    tone: order.status === "received" ? "success" : "neutral",
    label: orderStatuses[order.status],
  };
}

/**
 * What still has to be ordered: the suggestion without what is on its way.
 * Several orders may be open, so more can be coming than is suggested.
 */
export const netOrder = (suggested: number, onOrder: number) =>
  Math.max(0, suggested - onOrder);
