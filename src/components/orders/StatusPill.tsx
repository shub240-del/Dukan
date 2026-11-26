import { StatusBadge } from "@/components/ui/StatusBadge";
import type { OrderStatus } from "@/types";

const TONES = {
  new: "warn",
  accepted: "active",
  callback: "warn",
  done: "ok",
  cancelled: "neutral",
} as const;

const LABELS: Record<OrderStatus, string> = {
  new: "Awaiting you",
  accepted: "Accepted",
  callback: "Callback",
  done: "Done",
  cancelled: "Cancelled",
};

export function StatusPill({ status }: { status: OrderStatus }) {
  return <StatusBadge tone={TONES[status]}>{LABELS[status]}</StatusBadge>;
}
