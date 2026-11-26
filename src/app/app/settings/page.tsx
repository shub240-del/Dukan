"use client";

/**
 * Settings (spec §69).
 *
 * Writes to the store, so changes take effect immediately: turn off owner
 * WhatsApp notifications and the next order creates no owner message; turn
 * off masking and phone numbers appear unmasked in every table.
 */

import { useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Tabs } from "@/components/ui/Tabs";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  useActiveShop,
  useDemoStore,
  useShopSettings,
  type ShopSettings,
} from "@/stores/demo-store";

function Toggle({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 border-b border-[color:var(--color-sand-200)] py-3.5 last:border-0">
      <span className="min-w-0">
        <span className="block text-sm font-medium">{label}</span>
        <span className="mt-0.5 block text-xs leading-relaxed text-[color:var(--color-ink-500)]">
          {description}
        </span>
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition-colors ${
          checked
            ? "bg-[color:var(--color-forest-600)]"
            : "bg-[color:var(--color-sand-300)]"
        }`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${
            checked ? "left-[1.125rem]" : "left-0.5"
          }`}
        />
      </button>
    </label>
  );
}

export default function SettingsPage() {
  const shop = useActiveShop();
  const settings = useShopSettings();
  const updateSettings = useDemoStore((s) => s.updateSettings);
  const resetDemo = useDemoStore((s) => s.resetDemo);
  const [tab, setTab] = useState("shop");
  const [confirmReset, setConfirmReset] = useState(false);

  function set<K extends keyof ShopSettings>(key: K, value: ShopSettings[K]) {
    updateSettings(shop.shopId, { [key]: value } as Partial<ShopSettings>);
    toast.success("Setting saved");
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader title="Settings" subtitle={`Configuration for ${shop.name}.`} />

      <Tabs
        tabs={[
          { key: "shop", label: "Shop profile" },
          { key: "notifications", label: "Notifications" },
          { key: "privacy", label: "Privacy" },
          { key: "demo", label: "Demo controls" },
        ]}
        active={tab}
        onChange={setTab}
        idPrefix="settings"
      />

      {tab === "shop" && (
        <Card className="p-5">
          <h2 className="font-semibold">Shop profile</h2>
          <dl className="mt-3 divide-y divide-[color:var(--color-sand-200)] text-sm">
            {[
              ["Name", shop.name],
              ["Owner", shop.ownerName],
              ["Category", shop.type],
              ["Location", `${shop.locality}, ${shop.city}`],
              ["Hours", `${shop.openHours.open}–${shop.openHours.close}`],
              ["Timezone", shop.timezone],
              ["Delivery areas", shop.deliveryAreas.join(", ")],
              [
                "Minimum order",
                `₹${(shop.minOrderPaise / 100).toLocaleString("en-IN")}`,
              ],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 py-2.5">
                <dt className="text-[color:var(--color-ink-500)]">{k}</dt>
                <dd className="text-right font-medium capitalize">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs text-[color:var(--color-ink-500)]">
            Shop profile editing arrives with the Supabase wiring. Switch shops
            from the sidebar to see a different configuration.
          </p>
        </Card>
      )}

      {tab === "notifications" && (
        <Card className="p-5">
          <h2 className="font-semibold">Notifications</h2>
          <div className="mt-2">
            <Toggle
              label="Notify the owner on WhatsApp"
              description="When an order is captured, create the owner's order summary. Turn this off and the next order produces no owner message."
              checked={settings.notifyOwnerOnWhatsApp}
              onChange={(v) => set("notifyOwnerOnWhatsApp", v)}
            />
            <Toggle
              label="Notify the customer when you accept"
              description="The customer hears nothing until you accept. This controls whether they hear anything at all."
              checked={settings.notifyCustomerOnAccept}
              onChange={(v) => set("notifyCustomerOnAccept", v)}
            />
            <Toggle
              label="Accept orders outside opening hours"
              description="Capture requests for the next working period rather than turning the caller away."
              checked={settings.acceptAfterHoursOrders}
              onChange={(v) => set("acceptAfterHoursOrders", v)}
            />
          </div>

          <label className="mt-4 block">
            <span className="text-sm font-medium">
              Remind me after (minutes)
            </span>
            <input
              type="number"
              min={1}
              max={120}
              value={settings.ownerReminderMinutes}
              onChange={(e) =>
                set("ownerReminderMinutes", Number(e.target.value))
              }
              className="tabular mt-1 w-28 rounded-lg border border-[color:var(--color-sand-300)] bg-[color:var(--surface)] px-3 py-2 text-sm outline-none focus:border-[color:var(--color-forest-500)]"
            />
            <span className="mt-1 block text-xs text-[color:var(--color-ink-500)]">
              One reminder only, never repeated spam.
            </span>
          </label>
        </Card>
      )}

      {tab === "privacy" && (
        <Card className="p-5">
          <h2 className="font-semibold">Privacy &amp; retention</h2>
          <div className="mt-2">
            <Toggle
              label="Mask phone numbers in tables"
              description="Shows +9199900***45 instead of the full number across orders, calls and customers."
              checked={settings.maskPhoneNumbers}
              onChange={(v) => set("maskPhoneNumbers", v)}
            />
          </div>

          <label className="mt-4 block">
            <span className="text-sm font-medium">
              Call log retention (days)
            </span>
            <input
              type="number"
              min={1}
              max={365}
              value={settings.callLogRetentionDays}
              onChange={(e) =>
                set("callLogRetentionDays", Number(e.target.value))
              }
              className="tabular mt-1 w-28 rounded-lg border border-[color:var(--color-sand-300)] bg-[color:var(--surface)] px-3 py-2 text-sm outline-none focus:border-[color:var(--color-forest-500)]"
            />
          </label>

          <div className="mt-5 space-y-2 border-t border-[color:var(--color-sand-200)] pt-4 text-sm text-[color:var(--color-ink-500)]">
            <p className="flex items-center gap-2">
              <StatusBadge tone="ok">Off by default</StatusBadge>
              Raw call audio recording.
            </p>
            <p>
              Orders are business records and have their own retention,
              separate from call logs.
            </p>
            <p>
              Aadhaar, banking credentials, OTPs and payment PINs are never
              requested by the agent and never stored.
            </p>
            <p>
              Hiding a record in the interface is not deletion. Real deletion
              runs as a scheduled job once the database is wired.
            </p>
          </div>
        </Card>
      )}

      {tab === "demo" && (
        <Card className="p-5">
          <h2 className="font-semibold">Demo controls</h2>
          <p className="mt-1 text-sm text-[color:var(--color-ink-500)]">
            This application holds only synthetic demonstration records.
            Resetting restores the original judging scenario.
          </p>

          <div className="mt-4">
            {!confirmReset ? (
              <Button variant="outline" onClick={() => setConfirmReset(true)}>
                Reset demonstration data
              </Button>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="danger"
                  onClick={() => {
                    resetDemo();
                    setConfirmReset(false);
                    toast.success("Demo reset", {
                      description: "Back to the original judging scenario.",
                    });
                  }}
                >
                  Yes, reset everything
                </Button>
                <Button variant="ghost" onClick={() => setConfirmReset(false)}>
                  Cancel
                </Button>
              </div>
            )}
          </div>

          <p className="mt-4 text-xs text-[color:var(--color-ink-500)]">
            A reset clears orders, calls, messages, notifications and catalogue
            edits made in this browser. There is no live business data to
            endanger, because no live integration exists.
          </p>
        </Card>
      )}
    </div>
  );
}
