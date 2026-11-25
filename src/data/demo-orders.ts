/**
 * Seeded orders and calls.
 *
 * Spec §38: dashboard metrics "must reconcile with actual seed records" and
 * must not be hardcoded numbers that drift once the user interacts. So these
 * records are the source, and every metric on the overview is derived from
 * them by the selectors in this file.
 */

import type { Call, Order } from "@/types";
import { lineTotalPaise, sumPaise } from "@/lib/money";
import type { CartItem } from "@/types";

function line(
  itemId: string,
  itemName: string,
  quantity: number,
  unit: CartItem["unit"],
  unitPricePaise: number,
): CartItem {
  return {
    itemId,
    itemName,
    quantity,
    unit,
    unitPricePaise,
    lineTotalPaise: lineTotalPaise(unitPricePaise, quantity),
    catalogueVersion: 1,
    prescriptionFlag: false,
  };
}

function order(
  partial: Omit<Order, "totalPaise" | "updatedAt" | "idempotencyKey"> &
    Partial<Pick<Order, "idempotencyKey">>,
): Order {
  return {
    ...partial,
    totalPaise: sumPaise(partial.items.map((i) => i.lineTotalPaise)),
    idempotencyKey: partial.idempotencyKey ?? `seed-${partial.orderId}`,
    updatedAt: partial.createdAt,
  };
}

const TODAY = "2026-11-25";
const t = (hhmm: string) => `${TODAY}T${hhmm}:00.000+05:30`;

export const DEMO_ORDERS: Order[] = [
  order({
    orderId: "DL-2026-1042",
    shopId: "shop-sweets",
    customerId: "cust-001",
    callId: "CALL-2026-081",
    callerPhone: "+919990012345",
    customerName: "Lakshmi Narayanan",
    type: "pickup",
    items: [
      line("SWEET-001", "Mysore Pak", 0.25, "kg", 64000),
      line("SWEET-002", "Kaju Katli", 0.5, "kg", 80000),
    ],
    status: "new",
    language: "ta",
    customerConfirmedAt: t("18:42"),
    source: "demo",
    safetyFlags: [],
    catalogueVersion: 1,
    createdAt: t("18:42"),
  }),
  order({
    orderId: "DL-2026-1041",
    shopId: "shop-sweets",
    customerId: "cust-003",
    callId: "CALL-2026-079",
    callerPhone: "+919990034567",
    customerName: "Priya Raghavan",
    type: "delivery",
    addressText: "12, Thanikachalam Road, T. Nagar",
    landmark: "near Panagal Park",
    items: [
      line("SWEET-004", "Motichoor Laddu", 1, "kg", 48000),
      line("SNACK-001", "Samosa", 6, "piece", 2000),
    ],
    status: "accepted",
    language: "ta",
    customerConfirmedAt: t("18:10"),
    ownerAcceptedAt: t("18:13"),
    source: "demo",
    safetyFlags: [],
    catalogueVersion: 1,
    createdAt: t("18:10"),
  }),
  order({
    orderId: "DL-2026-1040",
    shopId: "shop-sweets",
    callId: "CALL-2026-076",
    callerPhone: "+919990078901",
    customerName: "Venkatesh S",
    type: "pickup",
    items: [line("SWEET-007", "Jalebi", 0.5, "kg", 32000)],
    status: "accepted",
    language: "ta",
    customerConfirmedAt: t("17:55"),
    ownerAcceptedAt: t("17:57"),
    source: "demo",
    safetyFlags: [],
    catalogueVersion: 1,
    createdAt: t("17:55"),
  }),
  order({
    orderId: "DL-2026-1039",
    shopId: "shop-sweets",
    callId: "CALL-2026-074",
    callerPhone: "+919990089012",
    customerName: "Anitha R",
    type: "delivery",
    addressText: "5th Street, Mambalam",
    items: [line("SWEET-006", "Badam Halwa", 0.5, "kg", 90000)],
    status: "new",
    language: "ta",
    customerConfirmedAt: t("17:30"),
    source: "demo",
    safetyFlags: [],
    catalogueVersion: 1,
    createdAt: t("17:30"),
  }),
  order({
    orderId: "DL-2026-1038",
    shopId: "shop-sweets",
    callId: "CALL-2026-071",
    callerPhone: "+919990090123",
    customerName: "Mohan Das",
    type: "pickup",
    items: [
      line("SWEET-008", "Gulab Jamun", 12, "piece", 3000),
      line("SWEET-009", "Rasgulla", 8, "piece", 2500),
    ],
    status: "accepted",
    language: "hinglish",
    customerConfirmedAt: t("16:48"),
    ownerAcceptedAt: t("16:51"),
    source: "demo",
    safetyFlags: [],
    catalogueVersion: 1,
    createdAt: t("16:48"),
  }),
  order({
    orderId: "DL-2026-1037",
    shopId: "shop-sweets",
    callId: "CALL-2026-068",
    callerPhone: "+919990011223",
    customerName: "Kavitha M",
    type: "delivery",
    addressText: "Kodambakkam High Road",
    items: [line("SNACK-003", "Mixture", 0.5, "kg", 40000)],
    status: "callback",
    language: "ta",
    customerConfirmedAt: t("16:20"),
    source: "demo",
    safetyFlags: ["ambiguous_delivery"],
    catalogueVersion: 1,
    createdAt: t("16:20"),
  }),
  order({
    orderId: "DL-2026-1036",
    shopId: "shop-sweets",
    callId: "CALL-2026-065",
    callerPhone: "+919990022334",
    customerName: "Suresh Babu",
    type: "pickup",
    items: [line("SWEET-005", "Milk Peda", 0.75, "kg", 52000)],
    status: "done",
    language: "ta",
    customerConfirmedAt: t("15:40"),
    ownerAcceptedAt: t("15:42"),
    source: "demo",
    safetyFlags: [],
    catalogueVersion: 1,
    createdAt: t("15:40"),
  }),
  order({
    orderId: "DL-2026-1035",
    shopId: "shop-sweets",
    callId: "CALL-2026-061",
    callerPhone: "+919990033445",
    customerName: "Divya K",
    type: "pickup",
    items: [line("SNACK-002", "Murukku", 0.5, "kg", 36000)],
    status: "done",
    language: "ta",
    customerConfirmedAt: t("14:55"),
    ownerAcceptedAt: t("14:58"),
    source: "demo",
    safetyFlags: [],
    catalogueVersion: 1,
    createdAt: t("14:55"),
  }),
  order({
    orderId: "DL-2026-1034",
    shopId: "shop-sweets",
    callId: "CALL-2026-058",
    callerPhone: "+919990044556",
    customerName: "Rajesh Iyer",
    type: "delivery",
    addressText: "Saidapet, 2nd Main",
    items: [line("SWEET-002", "Kaju Katli", 0.25, "kg", 80000)],
    status: "done",
    language: "hinglish",
    customerConfirmedAt: t("13:20"),
    ownerAcceptedAt: t("13:24"),
    source: "demo",
    safetyFlags: [],
    catalogueVersion: 1,
    createdAt: t("13:20"),
  }),
  order({
    orderId: "DL-2026-1033",
    shopId: "shop-sweets",
    callId: "CALL-2026-054",
    callerPhone: "+919990055667",
    customerName: "Fathima B",
    type: "pickup",
    items: [line("SWEET-007", "Jalebi", 0.25, "kg", 32000)],
    status: "cancelled",
    language: "ta",
    customerConfirmedAt: t("12:10"),
    source: "demo",
    safetyFlags: [],
    catalogueVersion: 1,
    createdAt: t("12:10"),
  }),
  order({
    orderId: "DL-2026-1032",
    shopId: "shop-sweets",
    callId: "CALL-2026-049",
    callerPhone: "+919990066778",
    customerName: "Arun Prakash",
    type: "pickup",
    items: [line("SWEET-001", "Mysore Pak", 0.5, "kg", 64000)],
    status: "done",
    language: "ta",
    customerConfirmedAt: t("11:35"),
    ownerAcceptedAt: t("11:37"),
    source: "demo",
    safetyFlags: [],
    catalogueVersion: 1,
    createdAt: t("11:35"),
  }),
  order({
    orderId: "DL-2026-1031",
    shopId: "shop-sweets",
    callId: "CALL-2026-045",
    callerPhone: "+919990077889",
    customerName: "Geetha L",
    type: "delivery",
    addressText: "Mambalam, Station Road",
    items: [line("SWEET-004", "Motichoor Laddu", 0.5, "kg", 48000)],
    status: "done",
    language: "ta",
    customerConfirmedAt: t("10:05"),
    ownerAcceptedAt: t("10:09"),
    source: "demo",
    safetyFlags: [],
    catalogueVersion: 1,
    createdAt: t("10:05"),
  }),
];

/**
 * Calls. Includes calls that produced NO order — which is the honest shape of
 * a day, and is what makes the conversion metric mean anything.
 */
export const DEMO_CALLS: Call[] = [
  ...DEMO_ORDERS.filter((o) => o.shopId === "shop-sweets").map<Call>((o) => ({
    callId: o.callId!,
    shopId: o.shopId,
    callerPhone: o.callerPhone,
    language: o.language,
    startedAt: o.createdAt,
    endedAt: o.createdAt,
    transcript: [],
    toolLog: [],
    outcome: "order_captured",
    orderId: o.orderId,
    mode: "simulated",
  })),
  // Asked for Rasmalai, which is out of stock today. Four of these — the
  // missed-demand insight on the dashboard is counted from exactly this.
  ...["083", "082", "080", "077"].map<Call>((n, i) => ({
    callId: `CALL-2026-${n}`,
    shopId: "shop-sweets",
    callerPhone: `+9199900${10000 + i}`,
    language: "ta" as const,
    startedAt: t("18:30"),
    endedAt: t("18:31"),
    transcript: [
      { speaker: "customer", text: "Rasmalai irukka?", at: t("18:30") },
      {
        speaker: "agent",
        text: "Rasmalai indha neram illa anna. Vera edhavathu venuma?",
        at: t("18:30"),
      },
    ],
    toolLog: [
      {
        at: t("18:30"),
        tool: "search_menu",
        input: { query: "rasmalai" },
        outcome: "found_out_of_stock",
        reason: "Item exists on the menu but in_stock is false today.",
      },
    ],
    outcome: "no_order",
    mode: "simulated",
  })),
  // Transferred to the owner.
  {
    callId: "CALL-2026-078",
    shopId: "shop-sweets",
    callerPhone: "+919990099887",
    language: "ta",
    startedAt: t("18:05"),
    endedAt: t("18:07"),
    transcript: [],
    toolLog: [
      {
        at: t("18:06"),
        tool: "transfer_to_owner",
        input: { reason: "bulk_order_enquiry" },
        outcome: "callback_requested",
        reason: "Requested quantity exceeded the configured phone-order limit.",
      },
    ],
    outcome: "transferred",
    mode: "simulated",
  },
  // Enquiries that never became orders.
  ...["075", "073", "072", "070", "067"].map<Call>((n, i) => ({
    callId: `CALL-2026-${n}`,
    shopId: "shop-sweets",
    callerPhone: `+9199900${20000 + i}`,
    language: (i % 2 === 0 ? "ta" : "hinglish") as "ta" | "hinglish",
    startedAt: t("17:00"),
    endedAt: t("17:01"),
    transcript: [],
    toolLog: [],
    outcome: "no_order",
    mode: "simulated",
  })),
];

/* -------------------------------------------------------------------------
   Derived metrics. The dashboard calls these; it does not hold its own
   numbers. Spec §38: "Derive metrics from state or database queries."
   ------------------------------------------------------------------------- */

export interface DashboardMetrics {
  /** Calls that reached DukaanLine (i.e. every call record we hold). */
  callsHandled: number;
  ordersCaptured: number;
  awaitingAcceptance: number;
  acceptedOrderValuePaise: number;
  averageOrderValuePaise: number;
  /** Captured orders / handled calls. */
  conversionRate: number;
}

export function computeMetrics(
  orders: Order[],
  calls: Call[],
  shopId: string,
): DashboardMetrics {
  const shopOrders = orders.filter((o) => o.shopId === shopId);
  const shopCalls = calls.filter((c) => c.shopId === shopId);

  // Accepted value counts orders the owner has actually accepted, which
  // includes those since completed. It is NOT revenue: nothing here is paid.
  const acceptedLike = shopOrders.filter(
    (o) => o.status === "accepted" || o.status === "done",
  );
  const acceptedValue = sumPaise(acceptedLike.map((o) => o.totalPaise));

  const captured = shopOrders.length;

  return {
    callsHandled: shopCalls.length,
    ordersCaptured: captured,
    awaitingAcceptance: shopOrders.filter((o) => o.status === "new").length,
    acceptedOrderValuePaise: acceptedValue,
    averageOrderValuePaise:
      acceptedLike.length > 0
        ? Math.round(acceptedValue / acceptedLike.length)
        : 0,
    conversionRate: shopCalls.length > 0 ? captured / shopCalls.length : 0,
  };
}

/** Count of calls that asked for something unavailable, by item name. */
export function computeMissedDemand(
  calls: Call[],
  shopId: string,
): Array<{ query: string; count: number }> {
  const counts = new Map<string, number>();
  for (const call of calls) {
    if (call.shopId !== shopId) continue;
    for (const entry of call.toolLog) {
      if (entry.tool === "search_menu" && entry.outcome === "found_out_of_stock") {
        const q = String(entry.input.query ?? "unknown");
        counts.set(q, (counts.get(q) ?? 0) + 1);
      }
    }
  }
  return [...counts.entries()]
    .map(([query, count]) => ({ query, count }))
    .sort((a, b) => b.count - a.count);
}
