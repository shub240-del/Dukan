"use client";

/**
 * Order actions, gated by the state machine (spec §45).
 *
 * The buttons shown are derived from `allowedTransitions`, so an illegal
 * transition is not merely rejected on click — it is never offered. A
 * cancelled order has no buttons because nothing can follow it.
 */

import { useState } from "react";
import { toast } from "sonner";
import { Check, PhoneForwarded, X, PackageCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useDemoStore, allowedTransitions } from "@/stores/demo-store";
import type { Order, OrderStatus } from "@/types";

const META: Record<
  OrderStatus,
  { label: string; icon: typeof Check; variant: "primary" | "outline" | "danger"; confirm?: string }
> = {
  accepted: { label: "Accept order", icon: Check, variant: "primary" },
  callback: {
    label: "Request callback",
    icon: PhoneForwarded,
    variant: "outline",
  },
  done: { label: "Mark done", icon: PackageCheck, variant: "primary" },
  cancelled: {
    label: "Cancel",
    icon: X,
    variant: "danger",
    confirm: "Cancel this order? The customer will not be told it was accepted.",
  },
  new: { label: "Reopen", icon: Check, variant: "outline" },
};

export function OrderActions({
  order,
  size = "md",
  onDone,
}: {
  order: Order;
  size?: "sm" | "md";
  onDone?: () => void;
}) {
  const transition = useDemoStore((s) => s.transitionOrder);
  const [pending, setPending] = useState<OrderStatus | null>(null);

  const options = allowedTransitions(order.status);

  if (options.length === 0) {
    return (
      <span className="text-xs text-[color:var(--color-ink-500)]">
        No further action — {order.status} is final.
      </span>
    );
  }

  function run(to: OrderStatus) {
    const meta = META[to];
    if (meta.confirm && pending !== to) {
      setPending(to);
      return;
    }
    setPending(null);

    const result = transition(order.orderId, to);
    if (!result.ok) {
      toast.error("Could not update the order", {
        description: result.error,
      });
      return;
    }

    const messages: Partial<Record<OrderStatus, string>> = {
      accepted: "Customer notified that the shop accepted it.",
      callback: "Customer told the shop will call back.",
      done: "Order closed.",
      cancelled: "Order cancelled.",
    };
    toast.success(`${order.orderId} → ${to}`, {
      description: messages[to],
    });
    onDone?.();
  }

  return (
    <div className="flex flex-wrap gap-2">
      {options.map((to) => {
        const meta = META[to];
        const Icon = meta.icon;
        const confirming = pending === to;

        return (
          <Button
            key={to}
            size={size}
            variant={confirming ? "danger" : meta.variant}
            onClick={() => run(to)}
            onBlur={() => confirming && setPending(null)}
          >
            <Icon className="h-3.5 w-3.5" />
            {confirming ? "Click again to confirm" : meta.label}
          </Button>
        );
      })}
    </div>
  );
}
