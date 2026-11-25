import { describe, it, expect } from "vitest";
import { DEMO_ORDERS, DEMO_CALLS, computeMetrics, computeMissedDemand } from "@/data/demo-orders";
import { sumPaise } from "@/lib/money";

describe("dashboard metrics reconcile with seed records", () => {
  const m = computeMetrics(DEMO_ORDERS, DEMO_CALLS, "shop-sweets");
  const orders = DEMO_ORDERS.filter(o => o.shopId === "shop-sweets");
  const calls = DEMO_CALLS.filter(c => c.shopId === "shop-sweets");

  it("orders captured equals the number of seeded orders", () => {
    expect(m.ordersCaptured).toBe(orders.length);
  });

  it("calls handled equals the number of seeded call records", () => {
    expect(m.callsHandled).toBe(calls.length);
  });

  it("awaiting equals the count of status=new", () => {
    expect(m.awaitingAcceptance).toBe(orders.filter(o => o.status === "new").length);
  });

  it("accepted value equals an independent sum of accepted+done orders", () => {
    const expected = sumPaise(
      orders.filter(o => o.status === "accepted" || o.status === "done")
            .map(o => o.totalPaise)
    );
    expect(m.acceptedOrderValuePaise).toBe(expected);
  });

  it("every order total equals the sum of its own line totals", () => {
    for (const o of DEMO_ORDERS) {
      expect(o.totalPaise).toBe(sumPaise(o.items.map(i => i.lineTotalPaise)));
    }
  });

  it("conversion rate is captured/handled and at most 1", () => {
    expect(m.conversionRate).toBeCloseTo(orders.length / calls.length);
    expect(m.conversionRate).toBeLessThanOrEqual(1);
  });

  it("missed demand counts the four rasmalai calls", () => {
    const missed = computeMissedDemand(DEMO_CALLS, "shop-sweets");
    expect(missed).toEqual([{ query: "rasmalai", count: 4 }]);
  });

  it("every order carries a unique idempotency key", () => {
    const keys = DEMO_ORDERS.map(o => o.idempotencyKey);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
