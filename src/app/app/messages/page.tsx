"use client";

/**
 * Messages (spec §61, §63, §64).
 *
 * A phone-shaped preview of the owner's and customer's messages. It is
 * labelled "Simulated inbox" everywhere, because presenting these as real
 * WhatsApp traffic would be exactly the false claim §91 forbids.
 *
 * The owner can accept an order straight from the message, which is how it
 * would work in production — the owner lives in WhatsApp, not in a dashboard.
 */

import { useMemo, useState } from "react";
import Link from "next/link";
import { Check, PhoneForwarded, Smartphone, Store, User } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Tabs } from "@/components/ui/Tabs";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { OrderActions } from "@/components/orders/OrderActions";
import {
  useShopMessages,
  useDemoStore,
  useActiveShop,
} from "@/stores/demo-store";
import { format } from "date-fns";

export default function MessagesPage() {
  const messages = useShopMessages();
  const orders = useDemoStore((s) => s.orders);
  const shop = useActiveShop();
  const [tab, setTab] = useState("owner");

  const owner = useMemo(
    () => messages.filter((m) => m.recipientType === "owner"),
    [messages],
  );
  const customer = useMemo(
    () => messages.filter((m) => m.recipientType === "customer"),
    [messages],
  );

  const list = tab === "owner" ? owner : customer;

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <PageHeader
        title="Messages"
        subtitle="What the shop and the customer actually receive."
      />

      <Card className="flex flex-wrap items-center gap-3 border-[color:var(--color-warn)]/30 bg-[color:var(--color-warn)]/[0.06] p-3.5">
        <Smartphone className="h-4 w-4 shrink-0" />
        <p className="min-w-0 flex-1 text-sm">
          <strong>Simulated inbox.</strong> WhatsApp Business Cloud is not
          connected and no message templates have been submitted for approval,
          so nothing here was delivered to a real phone.
        </p>
      </Card>

      <Tabs
        tabs={[
          { key: "owner", label: "To the shop", count: owner.length },
          { key: "customer", label: "To customers", count: customer.length },
        ]}
        active={tab}
        onChange={setTab}
        idPrefix="messages"
      />

      {list.length === 0 ? (
        <EmptyState
          title={
            tab === "owner"
              ? "No owner messages yet"
              : "No customer messages yet"
          }
          body={
            tab === "owner"
              ? "When the line captures an order, the summary the owner would receive appears here."
              : "A customer only hears from the shop after you accept their order. Accept one to see the message."
          }
          action={
            <Link href="/app/orders">
              <Button variant="accent" size="sm">Go to orders</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {list.map((m) => {
            const order = orders.find((o) => o.orderId === m.orderId);
            const isOwner = m.recipientType === "owner";

            return (
              <Card key={m.messageId} className="overflow-hidden">
                <div className="flex items-center justify-between gap-2 border-b border-[color:var(--color-sand-300)] bg-[color:var(--color-sand-100)] px-4 py-2.5">
                  <div className="flex min-w-0 items-center gap-2">
                    {isOwner ? (
                      <Store className="h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <User className="h-3.5 w-3.5 shrink-0" />
                    )}
                    <span className="truncate text-sm font-medium">
                      {m.recipientName}
                    </span>
                    <span className="hidden text-xs text-[color:var(--color-ink-500)] sm:inline">
                      · {m.channel}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-xs text-[color:var(--color-ink-500)]">
                      {format(new Date(m.createdAt), "d MMM, h:mm a")}
                    </span>
                    {/* Never "delivered" — no provider confirmed anything. */}
                    <StatusBadge tone="warn">{m.status}</StatusBadge>
                  </div>
                </div>

                <div className="p-4">
                  <div
                    className={`max-w-lg rounded-2xl px-4 py-3 ${
                      isOwner
                        ? "rounded-tl-sm bg-[color:var(--color-sand-200)]"
                        : "ml-auto rounded-tr-sm bg-[color:var(--color-forest-500)]/12"
                    }`}
                  >
                    <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed">
                      {m.body}
                    </pre>
                  </div>

                  {isOwner && order && order.status === "new" && (
                    <div className="mt-3 border-t border-dashed border-[color:var(--color-sand-300)] pt-3">
                      <p className="mb-2 text-xs text-[color:var(--color-ink-500)]">
                        Reply from the message, the way the owner would:
                      </p>
                      <OrderActions order={order} size="sm" />
                    </div>
                  )}

                  {isOwner && order && order.status !== "new" && (
                    <p className="mt-3 flex items-center gap-1.5 text-xs text-[color:var(--color-ink-500)]">
                      {order.status === "accepted" || order.status === "done" ? (
                        <Check className="h-3.5 w-3.5 text-[color:var(--color-ok)]" />
                      ) : (
                        <PhoneForwarded className="h-3.5 w-3.5" />
                      )}
                      Replied: {order.status}
                      {" · "}
                      <Link
                        href={`/app/orders/${order.orderId}`}
                        className="underline underline-offset-2"
                      >
                        open order
                      </Link>
                    </p>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Card className="p-4">
        <h2 className="text-sm font-semibold">Proposed message templates</h2>
        <p className="mt-1 text-xs text-[color:var(--color-ink-500)]">
          Drafted for submission to Meta. <strong>Not approved</strong> — no
          template ids exist yet.
        </p>
        <ul className="mt-3 space-y-2 text-xs">
          {[
            ["Owner order notification", "New order {{1}} from {{2}}. {{3}} Total: ₹{{4}}. Accept or request a callback."],
            ["Owner reminder", "Order {{1}} is still awaiting your review."],
            ["Customer confirmation", "Your order {{1}} from {{2}} has been accepted. Total ₹{{3}}."],
          ].map(([name, body]) => (
            <li
              key={name}
              className="rounded-lg border border-[color:var(--color-sand-300)] bg-[color:var(--surface)] p-2.5"
            >
              <span className="font-semibold">{name}</span>
              <code className="mt-1 block text-[color:var(--color-ink-500)]">
                {body}
              </code>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-[color:var(--color-ink-500)]">
          Reminders fire once after{" "}
          {useDemoStore.getState().settings[shop.shopId]?.ownerReminderMinutes ??
            10}{" "}
          minutes. Never repeated spam.
        </p>
      </Card>
    </div>
  );
}
