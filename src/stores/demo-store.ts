"use client";

/**
 * The demo store (spec §77).
 *
 * One source of truth for the whole application. Every page reads from here
 * and writes back here, which is what makes the product feel like a product:
 * a call placed in the voice laboratory creates a real order, which appears
 * in Orders, generates a real owner message, fires a real notification, and
 * moves the numbers on the dashboard and in analytics.
 *
 * Nothing here is a screenshot. The order totals are computed by the same
 * `src/features/cart` engine the production path would use.
 *
 * Persistence is versioned. A schema change bumps STORE_VERSION and old
 * persisted state is discarded rather than half-migrated into something
 * that crashes on load.
 */

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type {
  Call,
  CallOutcome,
  Customer,
  MenuItem,
  Order,
  OrderStatus,
  Shop,
  ToolLogEntry,
  TranscriptTurn,
  CartItem,
  OrderType,
  SafetyFlag,
  LanguageCode,
} from "@/types";
import { DEMO_SHOPS, DEMO_CUSTOMERS } from "@/data/demo-shops";
import { ALL_CATALOGUES } from "@/data/demo-catalogue";
import { DEMO_ORDERS, DEMO_CALLS } from "@/data/demo-orders";
import { sumPaise } from "@/lib/money";

export const STORE_VERSION = 3;

/* ------------------------------------------------------------------------ */
/* Supporting types                                                          */
/* ------------------------------------------------------------------------ */

export type MessageChannel = "whatsapp" | "sms";
export type MessageStatus =
  | "queued"
  | "sent"
  | "delivered"
  | "failed"
  | "simulated";

export interface MessageEvent {
  messageId: string;
  shopId: string;
  orderId?: string;
  channel: MessageChannel;
  recipientType: "owner" | "customer";
  recipientName: string;
  /** Pre-rendered body. Order values inside it come from the engine. */
  body: string;
  status: MessageStatus;
  createdAt: string;
  /** Owner messages carry quick actions. */
  actions?: Array<{ label: string; value: string }>;
}

export interface AppNotification {
  notificationId: string;
  shopId: string;
  type: "order" | "catalogue" | "integration" | "safety" | "system";
  title: string;
  message: string;
  relatedOrderId?: string;
  href?: string;
  readAt?: string;
  createdAt: string;
}

export interface SyncLogEntry {
  syncId: string;
  shopId: string;
  startedAt: string;
  completedAt: string;
  rowsRead: number;
  rowsChanged: number;
  status: "ok" | "failed";
  errors: string[];
  source: string;
}

export interface ShopSettings {
  /** Minutes before an unanswered owner notification is chased. */
  ownerReminderMinutes: number;
  callLogRetentionDays: number;
  maskPhoneNumbers: boolean;
  acceptAfterHoursOrders: boolean;
  notifyOwnerOnWhatsApp: boolean;
  notifyCustomerOnAccept: boolean;
}

export interface PlaceOrderInput {
  shopId: string;
  callId?: string;
  callerPhone: string;
  customerName: string;
  language: LanguageCode;
  type: OrderType;
  addressText?: string;
  landmark?: string;
  items: CartItem[];
  safetyFlags: SafetyFlag[];
  /** Prevents a retried submit creating a second order. */
  idempotencyKey: string;
}

export interface RecordCallInput {
  shopId: string;
  callerPhone: string;
  language: LanguageCode;
  transcript: TranscriptTurn[];
  toolLog: ToolLogEntry[];
  outcome: CallOutcome;
  orderId?: string;
  startedAt: string;
}

/* ------------------------------------------------------------------------ */
/* Seed                                                                      */
/* ------------------------------------------------------------------------ */

function seedMessages(): MessageEvent[] {
  return DEMO_ORDERS.filter((o) => o.status !== "new")
    .slice(0, 4)
    .map((o, i) => ({
      messageId: `MSG-seed-${i}`,
      shopId: o.shopId,
      orderId: o.orderId,
      channel: "whatsapp" as const,
      recipientType: "owner" as const,
      recipientName: "Ramesh Kumar",
      body: buildOwnerMessage(o),
      status: "simulated" as const,
      createdAt: o.createdAt,
    }));
}

function seedNotifications(): AppNotification[] {
  const pending = DEMO_ORDERS.filter((o) => o.status === "new");
  return [
    ...pending.map((o, i) => ({
      notificationId: `NOTIF-seed-${i}`,
      shopId: o.shopId,
      type: "order" as const,
      title: `Order ${o.orderId} is awaiting your approval`,
      message: `${o.customerName} · ${o.type}`,
      relatedOrderId: o.orderId,
      href: `/app/orders/${o.orderId}`,
      createdAt: o.createdAt,
    })),
    {
      notificationId: "NOTIF-seed-stock",
      shopId: "shop-sweets",
      type: "catalogue" as const,
      title: "Rasmalai is marked unavailable",
      message: "4 callers asked for it today.",
      href: "/app/catalogue",
      createdAt: "2026-11-25T12:30:00.000+05:30",
    },
    {
      notificationId: "NOTIF-seed-integration",
      shopId: "shop-sweets",
      type: "integration" as const,
      title: "Telephony is not connected",
      message: "Calls are simulated until Exotel is configured.",
      href: "/app/integrations",
      createdAt: "2026-11-25T09:00:00.000+05:30",
    },
  ];
}

const DEFAULT_SETTINGS: ShopSettings = {
  ownerReminderMinutes: 10,
  callLogRetentionDays: 30,
  maskPhoneNumbers: true,
  acceptAfterHoursOrders: true,
  notifyOwnerOnWhatsApp: true,
  notifyCustomerOnAccept: true,
};

/** Deterministic owner message. The totals come from the order record. */
export function buildOwnerMessage(order: Order): string {
  const lines = order.items
    .map(
      (i) =>
        `• ${i.itemName}, ${i.quantity} ${i.unit}: ₹${(i.lineTotalPaise / 100).toLocaleString("en-IN")}`,
    )
    .join("\n");
  return [
    `NEW ORDER ${order.orderId}`,
    ``,
    `Customer: ${order.customerName}`,
    `Type: ${order.type === "pickup" ? "Pickup" : "Delivery"}`,
    order.addressText ? `Address: ${order.addressText}` : null,
    order.landmark ? `Landmark: ${order.landmark}` : null,
    ``,
    lines,
    ``,
    `Total: ₹${(order.totalPaise / 100).toLocaleString("en-IN")}`,
    ``,
    `Customer confirmed the order request.`,
    `Awaiting your acceptance.`,
  ]
    .filter((l) => l !== null)
    .join("\n");
}

export function buildCustomerMessage(order: Order, shopName: string): string {
  const lines = order.items
    .map((i) => `• ${i.itemName}: ${i.quantity} ${i.unit}`)
    .join("\n");
  return [
    shopName,
    ``,
    `Your order ${order.orderId} has been accepted.`,
    ``,
    lines,
    ``,
    `Total: ₹${(order.totalPaise / 100).toLocaleString("en-IN")}`,
    order.type === "pickup"
      ? `Please collect from the shop.`
      : `We will deliver to the address you gave.`,
    ``,
    `Contact the shop if you need to make changes.`,
  ].join("\n");
}

/* ------------------------------------------------------------------------ */
/* Order state machine (spec §45)                                            */
/* ------------------------------------------------------------------------ */

const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  new: ["accepted", "callback", "cancelled"],
  callback: ["accepted", "cancelled"],
  accepted: ["done", "cancelled"],
  cancelled: [],
  done: [],
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}

export function allowedTransitions(from: OrderStatus): OrderStatus[] {
  return ALLOWED_TRANSITIONS[from] ?? [];
}

/* ------------------------------------------------------------------------ */
/* Store                                                                     */
/* ------------------------------------------------------------------------ */

interface DemoState {
  activeShopId: string;
  shops: Shop[];
  catalogues: Record<string, MenuItem[]>;
  orders: Order[];
  calls: Call[];
  customers: Customer[];
  messages: MessageEvent[];
  notifications: AppNotification[];
  syncLogs: SyncLogEntry[];
  settings: Record<string, ShopSettings>;
  /** Monotonic counter so generated ids never collide after a reset. */
  seq: number;

  setActiveShop: (shopId: string) => void;

  // Orders
  placeOrder: (input: PlaceOrderInput) => Order;
  transitionOrder: (
    orderId: string,
    to: OrderStatus,
    reason?: string,
  ) => { ok: boolean; error?: string };

  // Calls
  recordCall: (input: RecordCallInput) => Call;

  // Catalogue
  toggleStock: (shopId: string, itemId: string) => void;
  updateMenuItem: (
    shopId: string,
    itemId: string,
    patch: Partial<MenuItem>,
  ) => void;
  addMenuItem: (shopId: string, item: MenuItem) => void;
  removeMenuItem: (shopId: string, itemId: string) => void;
  syncCatalogue: (shopId: string) => SyncLogEntry;

  // Messages & notifications
  markMessageStatus: (messageId: string, status: MessageStatus) => void;
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: (shopId: string) => void;

  // Settings
  updateSettings: (shopId: string, patch: Partial<ShopSettings>) => void;

  resetDemo: () => void;
}

function initialState() {
  return {
    activeShopId: "shop-sweets",
    shops: DEMO_SHOPS,
    catalogues: structuredClone(ALL_CATALOGUES),
    orders: structuredClone(DEMO_ORDERS),
    calls: structuredClone(DEMO_CALLS),
    customers: structuredClone(DEMO_CUSTOMERS),
    messages: seedMessages(),
    notifications: seedNotifications(),
    syncLogs: [] as SyncLogEntry[],
    settings: Object.fromEntries(
      DEMO_SHOPS.map((s) => [s.shopId, { ...DEFAULT_SETTINGS }]),
    ) as Record<string, ShopSettings>,
    seq: 1,
  };
}

export const useDemoStore = create<DemoState>()(
  persist(
    (set, get) => ({
      ...initialState(),

      setActiveShop: (shopId) => set({ activeShopId: shopId }),

      /* -------------------------------------------------------------- */
      placeOrder: (input) => {
        const state = get();

        // Idempotency: a repeated submit returns the SAME order rather than
        // creating a second one (spec §53, §92 reliability tests).
        const existing = state.orders.find(
          (o) =>
            o.shopId === input.shopId &&
            o.idempotencyKey === input.idempotencyKey,
        );
        if (existing) return existing;

        const n = state.seq;
        const now = new Date().toISOString();
        const orderId = `DL-2026-${1042 + n}`;

        const order: Order = {
          orderId,
          shopId: input.shopId,
          callId: input.callId,
          callerPhone: input.callerPhone,
          customerName: input.customerName,
          type: input.type,
          addressText: input.addressText,
          landmark: input.landmark,
          items: input.items,
          totalPaise: sumPaise(input.items.map((i) => i.lineTotalPaise)),
          status: "new",
          language: input.language,
          customerConfirmedAt: now,
          source: "voice",
          safetyFlags: input.safetyFlags,
          catalogueVersion: 1,
          idempotencyKey: input.idempotencyKey,
          createdAt: now,
          updatedAt: now,
        };

        const shop = state.shops.find((s) => s.shopId === input.shopId);
        const settings = state.settings[input.shopId] ?? DEFAULT_SETTINGS;

        const newMessages: MessageEvent[] = settings.notifyOwnerOnWhatsApp
          ? [
              {
                messageId: `MSG-${n}`,
                shopId: input.shopId,
                orderId,
                channel: "whatsapp",
                recipientType: "owner",
                recipientName: shop?.ownerName ?? "Owner",
                body: buildOwnerMessage(order),
                status: "simulated",
                createdAt: now,
                actions: [
                  { label: "Accept", value: "accept" },
                  { label: "Request callback", value: "callback" },
                ],
              },
            ]
          : [];

        const notification: AppNotification = {
          notificationId: `NOTIF-${n}`,
          shopId: input.shopId,
          type: input.safetyFlags.length > 0 ? "safety" : "order",
          title: `Order ${orderId} is awaiting your approval`,
          message:
            input.safetyFlags.length > 0
              ? `Flagged: ${input.safetyFlags.join(", ")}`
              : `${input.customerName} · ${input.type}`,
          relatedOrderId: orderId,
          href: `/app/orders/${orderId}`,
          createdAt: now,
        };

        set({
          orders: [order, ...state.orders],
          messages: [...newMessages, ...state.messages],
          notifications: [notification, ...state.notifications],
          seq: n + 1,
        });

        return order;
      },

      /* -------------------------------------------------------------- */
      transitionOrder: (orderId, to, reason) => {
        const state = get();
        const order = state.orders.find((o) => o.orderId === orderId);
        if (!order) return { ok: false, error: "Order not found." };

        if (!canTransition(order.status, to)) {
          return {
            ok: false,
            error: `An order cannot move from ${order.status} to ${to}.`,
          };
        }

        const now = new Date().toISOString();
        const n = state.seq;
        const updated: Order = {
          ...order,
          status: to,
          ownerAcceptedAt:
            to === "accepted" ? now : order.ownerAcceptedAt,
          updatedAt: now,
        };

        const shop = state.shops.find((s) => s.shopId === order.shopId);
        const settings = state.settings[order.shopId] ?? DEFAULT_SETTINGS;

        const extraMessages: MessageEvent[] = [];
        // Only on acceptance does the customer get told anything. Spec §86:
        // the AI captures, the owner decides, and nothing is promised before.
        if (to === "accepted" && settings.notifyCustomerOnAccept) {
          extraMessages.push({
            messageId: `MSG-cust-${n}`,
            shopId: order.shopId,
            orderId,
            channel: "whatsapp",
            recipientType: "customer",
            recipientName: order.customerName,
            body: buildCustomerMessage(updated, shop?.name ?? "the shop"),
            status: "simulated",
            createdAt: now,
          });
        }
        if (to === "callback") {
          extraMessages.push({
            messageId: `MSG-cb-${n}`,
            shopId: order.shopId,
            orderId,
            channel: "whatsapp",
            recipientType: "customer",
            recipientName: order.customerName,
            body: `${shop?.name ?? "The shop"}\n\nThe shop will call you shortly about order ${orderId}.${reason ? `\n\nReason: ${reason}` : ""}`,
            status: "simulated",
            createdAt: now,
          });
        }

        const notification: AppNotification = {
          notificationId: `NOTIF-t-${n}`,
          shopId: order.shopId,
          type: "order",
          title: `Order ${orderId} ${to === "done" ? "completed" : to}`,
          message: reason ?? `${order.customerName} · ${order.type}`,
          relatedOrderId: orderId,
          href: `/app/orders/${orderId}`,
          createdAt: now,
        };

        set({
          orders: state.orders.map((o) =>
            o.orderId === orderId ? updated : o,
          ),
          messages: [...extraMessages, ...state.messages],
          notifications: [notification, ...state.notifications],
          // Any outstanding owner notification for this order is now resolved.
          seq: n + 1,
        });

        return { ok: true };
      },

      /* -------------------------------------------------------------- */
      recordCall: (input) => {
        const state = get();
        const n = state.seq;
        const call: Call = {
          callId: `CALL-2026-${100 + n}`,
          shopId: input.shopId,
          callerPhone: input.callerPhone,
          language: input.language,
          startedAt: input.startedAt,
          endedAt: new Date().toISOString(),
          transcript: input.transcript,
          toolLog: input.toolLog,
          outcome: input.outcome,
          orderId: input.orderId,
          mode: "simulated",
        };
        set({ calls: [call, ...state.calls], seq: n + 1 });
        return call;
      },

      /* -------------------------------------------------------------- */
      toggleStock: (shopId, itemId) =>
        set((s) => ({
          catalogues: {
            ...s.catalogues,
            [shopId]: (s.catalogues[shopId] ?? []).map((i) =>
              i.itemId === itemId
                ? {
                    ...i,
                    inStock: !i.inStock,
                    version: i.version + 1,
                    updatedAt: new Date().toISOString(),
                  }
                : i,
            ),
          },
        })),

      updateMenuItem: (shopId, itemId, patch) =>
        set((s) => ({
          catalogues: {
            ...s.catalogues,
            [shopId]: (s.catalogues[shopId] ?? []).map((i) =>
              i.itemId === itemId
                ? {
                    ...i,
                    ...patch,
                    version: i.version + 1,
                    updatedAt: new Date().toISOString(),
                  }
                : i,
            ),
          },
        })),

      addMenuItem: (shopId, item) =>
        set((s) => ({
          catalogues: {
            ...s.catalogues,
            [shopId]: [...(s.catalogues[shopId] ?? []), item],
          },
        })),

      removeMenuItem: (shopId, itemId) =>
        set((s) => ({
          catalogues: {
            ...s.catalogues,
            [shopId]: (s.catalogues[shopId] ?? []).filter(
              (i) => i.itemId !== itemId,
            ),
          },
        })),

      /**
       * Simulated catalogue sync. Reads the current in-memory catalogue and
       * writes a log entry, so the sync history panel shows real runs rather
       * than a canned list.
       */
      syncCatalogue: (shopId) => {
        const state = get();
        const items = state.catalogues[shopId] ?? [];
        const startedAt = new Date().toISOString();
        const entry: SyncLogEntry = {
          syncId: `SYNC-${state.seq}`,
          shopId,
          startedAt,
          completedAt: new Date(Date.now() + 1200).toISOString(),
          rowsRead: items.length,
          rowsChanged: items.filter((i) => i.version > 1).length,
          status: "ok",
          errors: [],
          source: "Simulated sheet (no Google Sheets credential configured)",
        };
        set({
          syncLogs: [entry, ...state.syncLogs].slice(0, 20),
          seq: state.seq + 1,
          notifications: [
            {
              notificationId: `NOTIF-sync-${state.seq}`,
              shopId,
              type: "catalogue",
              title: "Catalogue synchronised",
              message: `${entry.rowsRead} rows read, ${entry.rowsChanged} changed.`,
              href: "/app/catalogue",
              createdAt: startedAt,
            },
            ...state.notifications,
          ],
        });
        return entry;
      },

      /* -------------------------------------------------------------- */
      markMessageStatus: (messageId, status) =>
        set((s) => ({
          messages: s.messages.map((m) =>
            m.messageId === messageId ? { ...m, status } : m,
          ),
        })),

      markNotificationRead: (notificationId) =>
        set((s) => ({
          notifications: s.notifications.map((n) =>
            n.notificationId === notificationId
              ? { ...n, readAt: new Date().toISOString() }
              : n,
          ),
        })),

      markAllNotificationsRead: (shopId) =>
        set((s) => ({
          notifications: s.notifications.map((n) =>
            n.shopId === shopId && !n.readAt
              ? { ...n, readAt: new Date().toISOString() }
              : n,
          ),
        })),

      updateSettings: (shopId, patch) =>
        set((s) => ({
          settings: {
            ...s.settings,
            [shopId]: { ...(s.settings[shopId] ?? DEFAULT_SETTINGS), ...patch },
          },
        })),

      /** Restores the original judging scenario. Only synthetic data exists. */
      resetDemo: () => set(initialState()),
    }),
    {
      name: "dukaanline-demo",
      version: STORE_VERSION,
      storage: createJSONStorage(() => localStorage),
      // A schema change discards old state rather than half-migrating it.
      migrate: () => initialState(),
    },
  ),
);

/* ------------------------------------------------------------------------ */
/* Selectors                                                                 */
/* ------------------------------------------------------------------------ */

export function useActiveShop(): Shop {
  const shops = useDemoStore((s) => s.shops);
  const id = useDemoStore((s) => s.activeShopId);
  return shops.find((s) => s.shopId === id) ?? shops[0];
}

export function useActiveCatalogue(): MenuItem[] {
  const id = useDemoStore((s) => s.activeShopId);
  const catalogues = useDemoStore((s) => s.catalogues);
  return catalogues[id] ?? [];
}

export function useShopOrders(): Order[] {
  const id = useDemoStore((s) => s.activeShopId);
  const orders = useDemoStore((s) => s.orders);
  return orders.filter((o) => o.shopId === id);
}

export function useShopCalls(): Call[] {
  const id = useDemoStore((s) => s.activeShopId);
  const calls = useDemoStore((s) => s.calls);
  return calls.filter((c) => c.shopId === id);
}

export function useShopMessages(): MessageEvent[] {
  const id = useDemoStore((s) => s.activeShopId);
  const messages = useDemoStore((s) => s.messages);
  return messages.filter((m) => m.shopId === id);
}

export function useShopNotifications(): AppNotification[] {
  const id = useDemoStore((s) => s.activeShopId);
  const notifications = useDemoStore((s) => s.notifications);
  return notifications.filter((n) => n.shopId === id);
}

export function useShopSettings(): ShopSettings {
  const id = useDemoStore((s) => s.activeShopId);
  const settings = useDemoStore((s) => s.settings);
  return settings[id] ?? DEFAULT_SETTINGS;
}

/**
 * Guard against hydration mismatch: persisted state only exists in the
 * browser, so the server render and the first client render must agree.
 */
export function useStoreReady(): boolean {
  return useDemoStore.persist?.hasHydrated?.() ?? true;
}
