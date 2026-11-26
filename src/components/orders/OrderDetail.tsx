"use client";

/**
 * Order detail (spec §44).
 *
 * The owner reviews a structured record rather than replaying the call. The
 * timeline, the safety flags and the price-drift note are all derived from
 * stored state, not narrated.
 */

import Link from "next/link";
import { ArrowLeft, Copy, AlertTriangle, Info } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusPill } from "@/components/orders/StatusPill";
import { OrderActions } from "@/components/orders/OrderActions";
import { formatPaise } from "@/lib/money";
import { maskPhone } from "@/data/demo-shops";
import {
  useDemoStore,
  useActiveShop,
  useShopMessages,
  buildOwnerMessage,
} from "@/stores/demo-store";
import { format } from "date-fns";
import type { SafetyFlag } from "@/types";

const FLAG_COPY: Record<SafetyFlag, string> = {
  prescription_required:
    "Contains a prescription-required item. A pharmacist must verify a valid prescription before this is fulfilled.",
  unusual_quantity:
    "Quantity is above the limit configured for phone orders. Worth a glance before accepting.",
  ambiguous_delivery:
    "The caller gave a landmark but no full address. Confirm before dispatch.",
  outside_delivery_area: "The address sits outside the configured delivery areas.",
  below_minimum_order: "Total is below the shop's minimum order value.",
  after_hours: "Captured outside opening hours.",
};

export function OrderDetail({ id }: { id: string }) {
  const orders = useDemoStore((s) => s.orders);
  const calls = useDemoStore((s) => s.calls);
  const catalogues = useDemoStore((s) => s.catalogues);
  const shop = useActiveShop();
  const messages = useShopMessages();

  const order = orders.find((o) => o.orderId === id);

  if (!order) {
    return (
      <div className="mx-auto max-w-3xl">
        <EmptyState
          title="Order not found"
          body={`No order with id ${id} exists in this demo. It may have been cleared by a demo reset.`}
          action={
            <Link href="/app/orders">
              <Button variant="primary" size="sm">Back to orders</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const catalogue = catalogues[order.shopId] ?? [];
  const call = calls.find((c) => c.callId === order.callId);
  const orderMessages = messages.filter((m) => m.orderId === order.orderId);

  // Price drift: what the caller was quoted vs what the sheet says now.
  const drift = order.items
    .map((line) => {
      const current = catalogue.find((i) => i.itemId === line.itemId);
      return current && current.pricePaise !== line.unitPricePaise
        ? {
            itemName: line.itemName,
            quoted: line.unitPricePaise,
            current: current.pricePaise,
          }
        : null;
    })
    .filter(Boolean) as Array<{
    itemName: string;
    quoted: number;
    current: number;
  }>;

  const timeline = [
    { label: "Order captured", at: order.createdAt },
    order.customerConfirmedAt
      ? { label: "Customer confirmed", at: order.customerConfirmedAt }
      : null,
    order.ownerAcceptedAt
      ? { label: "You accepted", at: order.ownerAcceptedAt }
      : null,
    order.updatedAt !== order.createdAt
      ? { label: `Status → ${order.status}`, at: order.updatedAt }
      : null,
  ].filter(Boolean) as Array<{ label: string; at: string }>;

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Link
        href="/app/orders"
        className="inline-flex items-center gap-1.5 text-sm text-[color:var(--color-ink-500)] transition-colors hover:text-[color:var(--color-ink-900)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        All orders
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="tabular text-2xl font-bold">{order.orderId}</h1>
            <StatusPill status={order.status} />
          </div>
          <p className="mt-1 text-sm text-[color:var(--color-ink-500)]">
            {format(new Date(order.createdAt), "d MMM yyyy, h:mm a")} IST ·
            captured by voice
          </p>
        </div>
        <OrderActions order={order} />
      </div>

      {order.safetyFlags.length > 0 && (
        <Card className="border-[color:var(--color-warn)]/40 bg-[color:var(--color-warn)]/[0.07] p-4">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--color-warn)]" />
            <div>
              <p className="text-sm font-semibold">Needs your attention</p>
              <ul className="mt-1.5 space-y-1 text-sm">
                {order.safetyFlags.map((f) => (
                  <li key={f}>{FLAG_COPY[f]}</li>
                ))}
              </ul>
            </div>
          </div>
        </Card>
      )}

      {drift.length > 0 && (
        <Card className="border-[color:var(--color-sand-300)] bg-[color:var(--color-sand-50)] p-4">
          <div className="flex items-start gap-2.5">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--color-ink-500)]" />
            <div>
              <p className="text-sm font-semibold">
                Menu price changed after this order was quoted
              </p>
              <ul className="mt-1.5 space-y-1 text-sm text-[color:var(--color-ink-500)]">
                {drift.map((d) => (
                  <li key={d.itemName}>
                    {d.itemName}: quoted {formatPaise(d.quoted)}, menu now shows{" "}
                    {formatPaise(d.current)}.
                  </li>
                ))}
              </ul>
              <p className="mt-1.5 text-xs text-[color:var(--color-ink-500)]">
                The order keeps the price the customer was told.
              </p>
            </div>
          </div>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-4">
          <Card className="overflow-hidden">
            <h2 className="border-b border-[color:var(--color-sand-300)] px-5 py-3 font-semibold">
              Items
            </h2>
            <table className="w-full text-sm">
              <tbody>
                {order.items.map((line) => (
                  <tr
                    key={line.itemId}
                    className="border-b border-[color:var(--color-sand-200)] last:border-0"
                  >
                    <td className="px-5 py-3">
                      {line.itemName}
                      {line.prescriptionFlag && (
                        <StatusBadge tone="warn" className="ml-2">
                          Rx
                        </StatusBadge>
                      )}
                    </td>
                    <td className="tabular px-3 py-3 text-[color:var(--color-ink-500)]">
                      {line.quantity} {line.unit}
                    </td>
                    <td className="tabular px-3 py-3 text-right text-[color:var(--color-ink-500)]">
                      {formatPaise(line.unitPricePaise)}/{line.unit}
                    </td>
                    <td className="tabular px-5 py-3 text-right font-medium">
                      {formatPaise(line.lineTotalPaise)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-[color:var(--color-sand-100)]">
                  <td className="px-5 py-3 font-semibold" colSpan={3}>
                    Total
                  </td>
                  <td className="tabular px-5 py-3 text-right text-lg font-bold text-[color:var(--color-forest-800)]">
                    {formatPaise(order.totalPaise)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </Card>

          {orderMessages.length > 0 && (
            <Card className="overflow-hidden">
              <h2 className="border-b border-[color:var(--color-sand-300)] px-5 py-3 font-semibold">
                Communication
              </h2>
              <ul className="divide-y divide-[color:var(--color-sand-200)]">
                {orderMessages.map((m) => (
                  <li key={m.messageId} className="px-5 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium capitalize">
                        To {m.recipientType}: {m.recipientName}
                      </span>
                      <StatusBadge tone="warn">{m.status}</StatusBadge>
                    </div>
                    <pre className="mt-2 whitespace-pre-wrap font-sans text-xs leading-relaxed text-[color:var(--color-ink-500)]">
                      {m.body}
                    </pre>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="font-semibold">Customer</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-[color:var(--color-ink-500)]">Name</dt>
                <dd className="font-medium">{order.customerName}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[color:var(--color-ink-500)]">Phone</dt>
                <dd className="tabular font-medium">
                  {maskPhone(order.callerPhone)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[color:var(--color-ink-500)]">Language</dt>
                <dd className="font-medium uppercase">{order.language}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[color:var(--color-ink-500)]">Type</dt>
                <dd className="font-medium capitalize">{order.type}</dd>
              </div>
              {order.addressText && (
                <div className="flex justify-between gap-3">
                  <dt className="shrink-0 text-[color:var(--color-ink-500)]">
                    Address
                  </dt>
                  <dd className="text-right font-medium">
                    {order.addressText}
                  </dd>
                </div>
              )}
              {order.landmark && (
                <div className="flex justify-between gap-3">
                  <dt className="shrink-0 text-[color:var(--color-ink-500)]">
                    Landmark
                  </dt>
                  <dd className="text-right font-medium">{order.landmark}</dd>
                </div>
              )}
            </dl>

            <Button
              variant="outline"
              size="sm"
              className="mt-4 w-full"
              onClick={() => {
                navigator.clipboard?.writeText(buildOwnerMessage(order));
                toast.success("Order summary copied");
              }}
            >
              <Copy className="h-3.5 w-3.5" />
              Copy order summary
            </Button>
          </Card>

          <Card className="p-5">
            <h2 className="font-semibold">Timeline</h2>
            <ol className="mt-3 space-y-3">
              {timeline.map((t, i) => (
                <li key={i} className="flex gap-3">
                  <span className="relative mt-1 flex h-2 w-2 shrink-0">
                    <span className="h-2 w-2 rounded-full bg-[color:var(--color-forest-500)]" />
                    {i < timeline.length - 1 && (
                      <span className="absolute left-1/2 top-3 h-6 w-px -translate-x-1/2 bg-[color:var(--color-sand-300)]" />
                    )}
                  </span>
                  <span className="text-sm">
                    {t.label}
                    <span className="block text-xs text-[color:var(--color-ink-500)]">
                      {format(new Date(t.at), "d MMM, h:mm:ss a")}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          </Card>

          {call && (
            <Card className="p-5">
              <h2 className="font-semibold">Source call</h2>
              <p className="tabular mt-2 text-sm">{call.callId}</p>
              <p className="mt-1 text-xs text-[color:var(--color-ink-500)]">
                {call.transcript.length} turns · {call.toolLog.length} tool
                calls · {call.mode}
              </p>
              <Link href="/app/calls">
                <Button variant="outline" size="sm" className="mt-3 w-full">
                  Open in Live Calls
                </Button>
              </Link>
            </Card>
          )}

          <p className="text-xs text-[color:var(--color-ink-500)]">
            Order held for {shop.name}. Accepted value is not collected
            revenue — payment is out of scope.
          </p>
        </div>
      </div>
    </div>
  );
}
