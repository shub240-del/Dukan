"use client";

import { useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Tabs } from "@/components/ui/Tabs";
import { VoiceLab } from "@/components/voice/VoiceLab";
import { useActiveShop, useDemoStore } from "@/stores/demo-store";
import type { LanguageCode } from "@/types";

const LANG_LABELS: Record<LanguageCode, string> = {
  ta: "Tamil",
  hi: "Hindi",
  hinglish: "Hinglish",
  en: "English",
};

function AgentConfig() {
  const shop = useActiveShop();
  const shops = useDemoStore((s) => s.shops);
  const setShops = useDemoStore.setState;
  const [greeting, setGreeting] = useState(
    shop.greeting[shop.defaultLanguage] ?? shop.greeting.en ?? "",
  );

  function save() {
    setShops({
      shops: shops.map((s) =>
        s.shopId === shop.shopId
          ? { ...s, greeting: { ...s.greeting, [s.defaultLanguage]: greeting } }
          : s,
      ),
    });
    toast.success("Greeting saved", {
      description: "The next simulated call will open with it.",
    });
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="p-5">
        <h2 className="font-semibold">Shop greeting</h2>
        <p className="mt-1 text-sm text-[color:var(--color-ink-500)]">
          The first thing a caller hears. It must identify the assistant as
          automated — the agent never claims to be a person.
        </p>
        <textarea
          value={greeting}
          onChange={(e) => setGreeting(e.target.value)}
          rows={3}
          className="indic mt-3 w-full rounded-lg border border-[color:var(--color-sand-300)] bg-[color:var(--surface)] px-3 py-2 text-sm outline-none transition-colors focus:border-[color:var(--color-forest-500)]"
        />
        <div className="mt-3 flex items-center gap-2">
          <Button variant="primary" size="sm" onClick={save}>
            Save greeting
          </Button>
          <StatusBadge tone="warn">Audio preview: simulated</StatusBadge>
        </div>
        <p className="mt-2 text-xs text-[color:var(--color-ink-500)]">
          No speech synthesis provider is connected, so there is no audio to
          play. Text preview only.
        </p>
      </Card>

      <Card className="p-5">
        <h2 className="font-semibold">Languages &amp; escalation</h2>
        <dl className="mt-3 space-y-2.5 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-[color:var(--color-ink-500)]">Default</dt>
            <dd className="font-medium">{LANG_LABELS[shop.defaultLanguage]}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-[color:var(--color-ink-500)]">Supported</dt>
            <dd className="text-right font-medium">
              {shop.supportedLanguages.map((l) => LANG_LABELS[l]).join(", ")}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-[color:var(--color-ink-500)]">Hours</dt>
            <dd className="tabular font-medium">
              {shop.openHours.open}–{shop.openHours.close} IST
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-[color:var(--color-ink-500)]">Delivery areas</dt>
            <dd className="text-right font-medium">
              {shop.deliveryAreas.join(", ")}
            </dd>
          </div>
        </dl>

        <h3 className="mt-5 text-sm font-semibold">Always escalates</h3>
        <ul className="mt-2 space-y-1.5 text-sm text-[color:var(--color-ink-500)]">
          {[
            "Request for medical advice or dosage",
            "Prescription-required item",
            "Address outside the served area",
            "Quantity above the configured limit",
            "Two or more catalogue items match equally",
          ].map((t) => (
            <li key={t} className="flex gap-2">
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[color:var(--color-saffron-500)]" />
              {t}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

export default function VoiceAgentPage() {
  const [tab, setTab] = useState("lab");

  return (
    <div className="mx-auto max-w-[1400px] space-y-5">
      <PageHeader
        title="Voice agent"
        subtitle="Test the order line end to end, and configure how it speaks."
      />

      <Tabs
        tabs={[
          { key: "lab", label: "Test laboratory" },
          { key: "config", label: "Configuration" },
        ]}
        active={tab}
        onChange={setTab}
        idPrefix="voice"
      />

      {tab === "lab" ? <VoiceLab /> : <AgentConfig />}
    </div>
  );
}
