"use client";

/**
 * Integrations (spec §68, §91).
 *
 * The honest page. "Test connection" makes a real call to the health
 * endpoint for things that exist, and for everything else it says plainly
 * that there is nothing to test yet. It never returns a green tick for an
 * adapter that was never written.
 */

import { useState } from "react";
import { toast } from "sonner";
import { Plug, Check, X, AlertTriangle, Loader2 } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { IntegrationStatus } from "@/types";

interface Provider {
  key: string;
  name: string;
  purpose: string;
  status: IntegrationStatus;
  blocker: string;
  /** Whether a real connection test exists for this provider. */
  testable: boolean;
  phase: string;
}

const PROVIDERS: Provider[] = [
  {
    key: "wispr",
    name: "Wispr Flow",
    purpose: "Speech-to-text and text-to-speech for the order line",
    status: "not_configured",
    blocker:
      "API contract not supplied. The adapter exists and implements the full interface, but every method returns contract_unknown until the endpoint, auth scheme, audio encoding and response schema are documented.",
    testable: false,
    phase: "Blocked on documentation",
  },
  {
    key: "warp",
    name: "Warp",
    purpose: "Real-time speech-to-speech voice agent",
    status: "not_configured",
    blocker: "No adapter written. Scheduled after the conversation layer.",
    testable: false,
    phase: "Phase 3",
  },
  {
    key: "evon",
    name: "Evon",
    purpose: "Alias generation and message wording",
    status: "not_configured",
    blocker:
      "No adapter written. Note that Evon would never price or total anything — the order engine owns that permanently.",
    testable: false,
    phase: "Phase 3",
  },
  {
    key: "exotel",
    name: "Exotel",
    purpose: "Inbound call routing and unanswered-call forwarding",
    status: "not_configured",
    blocker:
      "No credentials and no adapter. Needs a provisioned number and KYC before any real call can be forwarded.",
    testable: false,
    phase: "Phase 3",
  },
  {
    key: "sheets",
    name: "Google Sheets",
    purpose: "Catalogue source of truth",
    status: "simulated",
    blocker:
      "Running on the in-app simulated sheet. Catalogue edits work and sync logs are real; they just do not touch a Google spreadsheet.",
    testable: false,
    phase: "Phase 2",
  },
  {
    key: "supabase",
    name: "Supabase",
    purpose: "Database, auth and row-level shop isolation",
    status: "simulated",
    blocker:
      "Migrations are written with RLS default-deny, but have not been run against a live Postgres. State currently lives in the browser.",
    testable: false,
    phase: "Phase 4",
  },
  {
    key: "whatsapp",
    name: "WhatsApp Business Cloud",
    purpose: "Owner notification and acceptance",
    status: "not_configured",
    blocker:
      "No adapter and no approved templates. Message bodies are drafted and visible in Messages, but nothing is delivered.",
    testable: false,
    phase: "Phase 4",
  },
  {
    key: "app",
    name: "Application health",
    purpose: "The app's own health endpoint",
    status: "live",
    blocker: "",
    testable: true,
    phase: "Live",
  },
];

const TONE: Record<IntegrationStatus, "ok" | "warn" | "neutral" | "err"> = {
  live: "ok",
  simulated: "warn",
  not_configured: "neutral",
  error: "err",
};

const LABEL: Record<IntegrationStatus, string> = {
  live: "Live",
  simulated: "Simulated",
  not_configured: "Not configured",
  error: "Error",
};

export default function IntegrationsPage() {
  const [testing, setTesting] = useState<string | null>(null);
  const [results, setResults] = useState<Record<string, string>>({});

  async function testConnection(p: Provider) {
    if (!p.testable) {
      // The rule from §68: never a button that returns success without
      // actually checking anything.
      toast.error(`Nothing to test for ${p.name}`, {
        description:
          "No adapter is implemented, so a connection test would be theatre.",
      });
      return;
    }

    setTesting(p.key);
    try {
      const res = await fetch("/api/health");
      const ok = res.ok;
      const body = ok ? await res.json() : null;
      setResults((r) => ({
        ...r,
        [p.key]: ok
          ? `HTTP ${res.status} · ${body?.status ?? "ok"}`
          : `HTTP ${res.status}`,
      }));
      if (ok) toast.success(`${p.name} reachable`);
      else toast.error(`${p.name} returned HTTP ${res.status}`);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Request failed";
      setResults((r) => ({ ...r, [p.key]: msg }));
      toast.error(`${p.name} unreachable`, { description: msg });
    } finally {
      setTesting(null);
    }
  }

  const live = PROVIDERS.filter((p) => p.status === "live").length;
  const simulated = PROVIDERS.filter((p) => p.status === "simulated").length;

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PageHeader
        title="Integrations"
        subtitle="What is actually connected, stated plainly."
      />

      <Card className="flex flex-wrap items-center gap-4 p-4">
        <Plug className="h-4 w-4 shrink-0" />
        <p className="min-w-0 flex-1 text-sm">
          <strong>
            {live} live · {simulated} simulated ·{" "}
            {PROVIDERS.length - live - simulated} not configured.
          </strong>{" "}
          No provider on this page is marked connected unless its adapter is
          implemented and tested.
        </p>
      </Card>

      <div className="grid gap-3 md:grid-cols-2">
        {PROVIDERS.map((p) => (
          <Card key={p.key} className="flex flex-col p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold">{p.name}</h2>
                <p className="mt-0.5 text-xs text-[color:var(--color-ink-500)]">
                  {p.purpose}
                </p>
              </div>
              <StatusBadge tone={TONE[p.status]}>
                {p.status === "live" ? (
                  <Check className="h-3 w-3" />
                ) : p.status === "simulated" ? (
                  <AlertTriangle className="h-3 w-3" />
                ) : (
                  <X className="h-3 w-3" />
                )}
                {LABEL[p.status]}
              </StatusBadge>
            </div>

            {p.blocker && (
              <p className="mt-3 flex-1 text-sm leading-relaxed text-[color:var(--color-ink-500)]">
                {p.blocker}
              </p>
            )}

            {results[p.key] && (
              <p className="tabular mt-3 rounded-lg bg-[color:var(--color-sand-100)] px-3 py-2 text-xs">
                Last test: {results[p.key]}
              </p>
            )}

            <div className="mt-4 flex items-center gap-2">
              <Button
                size="sm"
                variant={p.testable ? "primary" : "outline"}
                onClick={() => testConnection(p)}
                disabled={testing === p.key}
              >
                {testing === p.key && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                {p.testable ? "Test connection" : "Nothing to test"}
              </Button>
              <span className="text-xs text-[color:var(--color-ink-500)]">
                {p.phase}
              </span>
            </div>
          </Card>
        ))}
      </div>

      <Card className="p-4">
        <h2 className="text-sm font-semibold">Credentials</h2>
        <p className="mt-1.5 text-sm text-[color:var(--color-ink-500)]">
          Every provider secret is read server-side from environment variables
          and is never sent to the browser. There is deliberately no field on
          this page to paste an API key into — see{" "}
          <code className="rounded bg-[color:var(--color-sand-200)] px-1 py-0.5 text-xs">
            .env.example
          </code>{" "}
          for the variable names.
        </p>
      </Card>
    </div>
  );
}
