"use client";

/**
 * Catalogue (spec §47, §49).
 *
 * The voice agent can only offer what is on this page, so editing here
 * changes what the next call can sell. Toggle Rasmalai back in stock, run a
 * call, and the agent's answer changes — that loop is the demo.
 */

import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Search,
  RefreshCw,
  Plus,
  Check,
  X,
  FileSpreadsheet,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Drawer } from "@/components/ui/Drawer";
import { formatPaise, rupeesToPaise } from "@/lib/money";
import { normalizeText, findAliasCollisions } from "@/lib/search";
import {
  useActiveCatalogue,
  useActiveShop,
  useDemoStore,
} from "@/stores/demo-store";
import type { MenuItem, Unit } from "@/types";
import { RelativeTime } from "@/components/ui/Time";

const UNITS: Unit[] = [
  "kg", "piece", "can", "bottle", "pack", "strip", "sachet", "roll",
];

export default function CataloguePage() {
  const shop = useActiveShop();
  const catalogue = useActiveCatalogue();
  const toggleStock = useDemoStore((s) => s.toggleStock);
  const updateItem = useDemoStore((s) => s.updateMenuItem);
  const addItem = useDemoStore((s) => s.addMenuItem);
  const syncCatalogue = useDemoStore((s) => s.syncCatalogue);
  const syncLogs = useDemoStore((s) => s.syncLogs);

  const [query, setQuery] = useState("");
  const [syncing, setSyncing] = useState(false);
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const [adding, setAdding] = useState(false);

  const filtered = useMemo(() => {
    const q = normalizeText(query);
    if (!q) return catalogue;
    return catalogue.filter(
      (i) =>
        normalizeText(i.name).includes(q) ||
        normalizeText(i.category).includes(q) ||
        i.aliases.some((a) => normalizeText(a).includes(q)),
    );
  }, [catalogue, query]);

  const collisions = useMemo(
    () => findAliasCollisions(catalogue),
    [catalogue],
  );

  const inStock = catalogue.filter((i) => i.inStock).length;
  const lastSync = syncLogs.find((l) => l.shopId === shop.shopId);

  function runSync() {
    setSyncing(true);
    // A short delay so the staged progress is legible; the work itself is
    // instant because the "sheet" is local.
    setTimeout(() => {
      const entry = syncCatalogue(shop.shopId);
      setSyncing(false);
      toast.success("Catalogue synchronised", {
        description: `${entry.rowsRead} rows read, ${entry.rowsChanged} changed. Simulated sheet.`,
      });
    }, 900);
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <PageHeader
        title="Your menu"
        subtitle="The voice agent only offers products from this catalogue."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={runSync} disabled={syncing}>
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
              {syncing ? "Syncing…" : "Sync now"}
            </Button>
            <Button variant="accent" size="sm" onClick={() => setAdding(true)}>
              <Plus className="h-3.5 w-3.5" />
              Add item
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-4">
        {[
          { label: "Total items", value: String(catalogue.length) },
          { label: "In stock", value: String(inStock) },
          {
            label: "Out of stock",
            value: String(catalogue.length - inStock),
          },
          {
            label: "Last sync",
            value: lastSync ? "" : "Never",
            relative: lastSync?.startedAt,
          },
        ].map((m) => (
          <Card key={m.label} className="p-4">
            <p className="text-sm text-[color:var(--color-ink-500)]">
              {m.label}
            </p>
            <p className="tabular mt-1 text-xl font-bold">
              {m.relative ? (
                <RelativeTime value={m.relative} />
              ) : (
                m.value
              )}
            </p>
          </Card>
        ))}
      </div>

      <Card className="flex flex-wrap items-center gap-3 border-[color:var(--color-sand-300)] bg-[color:var(--color-sand-50)] p-3.5">
        <FileSpreadsheet className="h-4 w-4 shrink-0 text-[color:var(--color-ink-500)]" />
        <p className="min-w-0 flex-1 text-sm">
          <strong>Simulated sheet.</strong> No Google Sheets credential is
          configured, so this catalogue is the source of truth and edits here
          take effect immediately.
        </p>
      </Card>

      {collisions.size > 0 && (
        <Card className="border-[color:var(--color-warn)]/40 bg-[color:var(--color-warn)]/[0.07] p-4">
          <p className="text-sm font-semibold">Alias collisions</p>
          <ul className="mt-1.5 space-y-1 text-sm">
            {[...collisions].map(([alias, ids]) => (
              <li key={alias}>
                &ldquo;{alias}&rdquo; is claimed by {ids.join(" and ")}. The
                agent will treat it as ambiguous and ask the caller.
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[color:var(--color-ink-500)]" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name, alias or category…"
          className="w-full rounded-lg border border-[color:var(--color-sand-300)] bg-[color:var(--surface)] py-2 pl-9 pr-3 text-sm outline-none transition-colors focus:border-[color:var(--color-forest-500)]"
        />
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-[color:var(--color-sand-300)] text-left text-xs uppercase tracking-wide text-[color:var(--color-ink-500)]">
                <th className="px-4 py-2.5 font-medium">Item</th>
                <th className="px-3 py-2.5 font-medium">Aliases</th>
                <th className="px-3 py-2.5 text-right font-medium">Price</th>
                <th className="px-3 py-2.5 font-medium">Step</th>
                <th className="px-3 py-2.5 font-medium">Availability</th>
                <th className="px-4 py-2.5 font-medium">Edit</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr
                  key={item.itemId}
                  className="border-b border-[color:var(--color-sand-200)] transition-colors last:border-0 hover:bg-[color:var(--color-sand-100)]"
                >
                  <td className="px-4 py-3">
                    <span className="font-medium">{item.name}</span>
                    {item.needsPrescription && (
                      <StatusBadge tone="warn" className="ml-2">Rx</StatusBadge>
                    )}
                    <span className="tabular block text-xs text-[color:var(--color-ink-500)]">
                      {item.itemId} · {item.category}
                    </span>
                  </td>
                  <td className="indic max-w-[220px] px-3 py-3 text-xs text-[color:var(--color-ink-500)]">
                    {item.aliases.slice(0, 4).join(", ")}
                    {item.aliases.length > 4 && ` +${item.aliases.length - 4}`}
                  </td>
                  <td className="tabular px-3 py-3 text-right font-medium">
                    {formatPaise(item.pricePaise)}
                    <span className="block text-xs font-normal text-[color:var(--color-ink-500)]">
                      per {item.unit}
                    </span>
                  </td>
                  <td className="tabular px-3 py-3 text-xs text-[color:var(--color-ink-500)]">
                    {item.quantityStep} {item.unit}
                  </td>
                  <td className="px-3 py-3">
                    <button
                      onClick={() => {
                        toggleStock(shop.shopId, item.itemId);
                        toast.success(
                          `${item.name} marked ${item.inStock ? "out of stock" : "in stock"}`,
                          {
                            description:
                              "The next call will reflect this immediately.",
                          },
                        );
                      }}
                      className="transition-transform active:scale-95"
                      aria-label={`Toggle stock for ${item.name}`}
                    >
                      <StatusBadge tone={item.inStock ? "ok" : "err"}>
                        {item.inStock ? (
                          <Check className="h-3 w-3" />
                        ) : (
                          <X className="h-3 w-3" />
                        )}
                        {item.inStock ? "In stock" : "Out of stock"}
                      </StatusBadge>
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setEditing(item)}
                    >
                      Edit
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {syncLogs.length > 0 && (
        <Card className="overflow-hidden">
          <h2 className="border-b border-[color:var(--color-sand-300)] px-5 py-3 font-semibold">
            Sync history
          </h2>
          <ul className="divide-y divide-[color:var(--color-sand-200)]">
            {syncLogs.slice(0, 6).map((l) => (
              <li
                key={l.syncId}
                className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 text-sm"
              >
                <span>
                  <RelativeTime value={l.startedAt} />
                  <span className="block text-xs text-[color:var(--color-ink-500)]">
                    {l.source}
                  </span>
                </span>
                <span className="tabular text-xs text-[color:var(--color-ink-500)]">
                  {l.rowsRead} read · {l.rowsChanged} changed
                </span>
                <StatusBadge tone={l.status === "ok" ? "ok" : "err"}>
                  {l.status}
                </StatusBadge>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <ItemEditor
        item={editing}
        open={!!editing}
        onClose={() => setEditing(null)}
        onSave={(patch) => {
          if (!editing) return;
          updateItem(shop.shopId, editing.itemId, patch);
          toast.success(`${editing.name} updated`);
          setEditing(null);
        }}
      />

      <ItemEditor
        item={null}
        open={adding}
        onClose={() => setAdding(false)}
        onSave={(patch) => {
          const id = `NEW-${Date.now().toString().slice(-5)}`;
          addItem(shop.shopId, {
            itemId: id,
            shopId: shop.shopId,
            name: patch.name ?? "Untitled item",
            category: patch.category ?? "General",
            aliases: patch.aliases ?? [],
            unit: patch.unit ?? "piece",
            pricePaise: patch.pricePaise ?? 0,
            inStock: true,
            needsPrescription: false,
            quantityStep: patch.quantityStep ?? 1,
            maxQuantity: patch.maxQuantity ?? 20,
            active: true,
            version: 1,
            updatedAt: new Date().toISOString(),
          });
          toast.success(`${patch.name} added to the menu`);
          setAdding(false);
        }}
      />
    </div>
  );
}

function ItemEditor({
  item,
  open,
  onClose,
  onSave,
}: {
  item: MenuItem | null;
  open: boolean;
  onClose: () => void;
  onSave: (patch: Partial<MenuItem>) => void;
}) {
  const [name, setName] = useState(item?.name ?? "");
  const [rupees, setRupees] = useState(
    item ? String(item.pricePaise / 100) : "",
  );
  const [unit, setUnit] = useState<Unit>(item?.unit ?? "piece");
  const [aliases, setAliases] = useState(item?.aliases.join(", ") ?? "");
  const [step, setStep] = useState(String(item?.quantityStep ?? 1));
  const [error, setError] = useState<string | null>(null);

  // Re-seed the form when a different item is opened.
  const [seeded, setSeeded] = useState(item?.itemId);
  if (seeded !== item?.itemId) {
    setSeeded(item?.itemId);
    setName(item?.name ?? "");
    setRupees(item ? String(item.pricePaise / 100) : "");
    setUnit(item?.unit ?? "piece");
    setAliases(item?.aliases.join(", ") ?? "");
    setStep(String(item?.quantityStep ?? 1));
    setError(null);
  }

  function submit() {
    setError(null);
    if (!name.trim()) return setError("Name is required.");

    let pricePaise: number;
    try {
      // Validated by the money engine, so a bad price is rejected here
      // rather than becoming a wrong quote on a call.
      pricePaise = rupeesToPaise(Number(rupees));
    } catch (e) {
      return setError(
        e instanceof Error ? e.message : "Price is not a valid amount.",
      );
    }

    const stepNum = Number(step);
    if (!Number.isFinite(stepNum) || stepNum <= 0) {
      return setError("Quantity step must be greater than zero.");
    }

    onSave({
      name: name.trim(),
      pricePaise,
      unit,
      quantityStep: stepNum,
      aliases: aliases
        .split(",")
        .map((a) => a.trim())
        .filter(Boolean),
    });
  }

  return (
    <Drawer open={open} onClose={onClose} title={item ? `Edit ${item.name}` : "Add menu item"}>
      <div className="space-y-4">
        <label className="block">
          <span className="text-sm font-medium">Name</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full rounded-lg border border-[color:var(--color-sand-300)] bg-[color:var(--surface)] px-3 py-2 text-sm outline-none focus:border-[color:var(--color-forest-500)]"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="text-sm font-medium">Price (₹)</span>
            <input
              value={rupees}
              onChange={(e) => setRupees(e.target.value)}
              inputMode="decimal"
              className="tabular mt-1 w-full rounded-lg border border-[color:var(--color-sand-300)] bg-[color:var(--surface)] px-3 py-2 text-sm outline-none focus:border-[color:var(--color-forest-500)]"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium">Unit</span>
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value as Unit)}
              className="mt-1 w-full rounded-lg border border-[color:var(--color-sand-300)] bg-[color:var(--surface)] px-3 py-2 text-sm outline-none"
            >
              {UNITS.map((u) => (
                <option key={u} value={u}>{u}</option>
              ))}
            </select>
          </label>
        </div>

        <label className="block">
          <span className="text-sm font-medium">Smallest sellable step</span>
          <input
            value={step}
            onChange={(e) => setStep(e.target.value)}
            inputMode="decimal"
            className="tabular mt-1 w-full rounded-lg border border-[color:var(--color-sand-300)] bg-[color:var(--surface)] px-3 py-2 text-sm outline-none focus:border-[color:var(--color-forest-500)]"
          />
          <span className="mt-1 block text-xs text-[color:var(--color-ink-500)]">
            0.25 for sweets sold by quarter kilo; 1 for anything whole.
          </span>
        </label>

        <label className="block">
          <span className="text-sm font-medium">Aliases</span>
          <textarea
            value={aliases}
            onChange={(e) => setAliases(e.target.value)}
            rows={3}
            className="indic mt-1 w-full rounded-lg border border-[color:var(--color-sand-300)] bg-[color:var(--surface)] px-3 py-2 text-sm outline-none focus:border-[color:var(--color-forest-500)]"
          />
          <span className="mt-1 block text-xs text-[color:var(--color-ink-500)]">
            Comma separated. What customers actually say — regional spellings
            and script both work.
          </span>
        </label>

        {error && (
          <p className="rounded-lg bg-[color:var(--color-err)]/10 px-3 py-2 text-sm text-[color:var(--color-err)]">
            {error}
          </p>
        )}

        <div className="flex gap-2">
          <Button variant="primary" onClick={submit} className="flex-1">
            {item ? "Save changes" : "Add to menu"}
          </Button>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
        </div>
      </div>
    </Drawer>
  );
}
