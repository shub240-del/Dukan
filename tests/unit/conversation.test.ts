/**
 * Conversation engine tests.
 *
 * These assert the behaviour a judge will see in the demo, so a regression
 * here would mean the demo starts lying.
 */

import { describe, it, expect } from "vitest";
import {
  startSession,
  handleUtterance,
  sessionReady,
  type SessionState,
} from "@/features/conversation/engine";
import { SCENARIOS, scenarioByKey } from "@/data/demo-scenarios";
import { getShop } from "@/data/demo-shops";
import { catalogueForShop } from "@/data/demo-catalogue";
import { cartTotalPaise, isConfirmed } from "@/features/cart/engine";
import { formatPaise } from "@/lib/money";

/** Run a whole scenario through the engine. */
function runScenario(key: string): SessionState {
  const scenario = scenarioByKey(key)!;
  const shop = getShop(scenario.shopId)!;
  const catalogue = catalogueForShop(scenario.shopId);

  let state = startSession(shop, scenario.language, `test-${key}`);
  for (const step of scenario.steps) {
    state = handleUtterance(
      state,
      step.customer,
      shop,
      catalogue,
      scenario.language,
      step,
    );
  }
  return state;
}

describe("every scenario runs without throwing", () => {
  for (const s of SCENARIOS) {
    it(`${s.key} completes`, () => {
      const state = runScenario(s.key);
      expect(state.transcript.length).toBeGreaterThan(1);
      expect(state.toolLog.length).toBeGreaterThan(0);
    });
  }
});

describe("sweets_tamil — the headline demo", () => {
  const state = runScenario("sweets_tamil");

  it("builds a two-line cart from one Tamil utterance", () => {
    expect(state.cart.items).toHaveLength(2);
    expect(state.cart.items.map((i) => i.itemId)).toEqual([
      "SWEET-001",
      "SWEET-002",
    ]);
  });

  it("totals exactly ₹560", () => {
    expect(cartTotalPaise(state.cart)).toBe(56000);
    expect(formatPaise(cartTotalPaise(state.cart))).toBe("₹560");
  });

  it("ends confirmed and ready to place", () => {
    expect(isConfirmed(state.cart)).toBe(true);
    expect(
      sessionReady(
        state,
        getShop("shop-sweets")!,
        catalogueForShop("shop-sweets"),
      ),
    ).toBe(true);
  });

  it("logs a search before every add", () => {
    const tools = state.toolLog.map((t) => t.tool);
    expect(tools.filter((t) => t === "search_menu").length).toBeGreaterThan(0);
    expect(tools).toContain("add_item");
    expect(tools.indexOf("search_menu")).toBeLessThan(tools.indexOf("add_item"));
  });
});

describe("water_hinglish", () => {
  const state = runScenario("water_hinglish");

  it("totals ₹100 for two cans", () => {
    expect(cartTotalPaise(state.cart)).toBe(10000);
  });

  it("accepts a landmark inside the served area", () => {
    expect(state.cart.delivery?.type).toBe("delivery");
    expect(state.cart.delivery?.landmark).toBe("temple ke peeche");
  });
});

describe("ambiguous — the refusal to guess", () => {
  it("asks the caller which kaju item they meant", () => {
    const scenario = scenarioByKey("ambiguous")!;
    const shop = getShop(scenario.shopId)!;
    const catalogue = catalogueForShop(scenario.shopId);

    let state = startSession(shop, scenario.language, "amb");
    state = handleUtterance(
      state,
      scenario.steps[0].customer,
      shop,
      catalogue,
      scenario.language,
      scenario.steps[0],
    );

    expect(state.pendingCandidates?.map((c) => c.itemId)).toEqual(
      expect.arrayContaining(["SWEET-002", "SWEET-003"]),
    );
    expect(state.cart.items).toHaveLength(0);
    expect(state.toolLog.some((t) => t.outcome === "ambiguous")).toBe(true);
  });

  it("adds the right item once the caller picks", () => {
    const state = runScenario("ambiguous");
    expect(state.cart.items).toHaveLength(1);
    expect(state.cart.items[0].itemId).toBe("SWEET-002");
    expect(cartTotalPaise(state.cart)).toBe(40000);
  });
});

describe("out_of_stock", () => {
  const state = runScenario("out_of_stock");

  it("never adds the unavailable item", () => {
    expect(state.cart.items).toHaveLength(0);
  });

  it("logs that the item exists but is out of stock", () => {
    expect(
      state.toolLog.some((t) => t.outcome === "found_out_of_stock"),
    ).toBe(true);
  });

  it("tells the caller plainly", () => {
    const agentSaid = state.transcript
      .filter((t) => t.speaker === "agent")
      .map((t) => t.text)
      .join(" ");
    expect(agentSaid).toMatch(/Rasmalai/i);
  });
});

describe("change_mind", () => {
  const state = runScenario("change_mind");

  it("ends at ₹200 after the reduction", () => {
    expect(cartTotalPaise(state.cart)).toBe(20000);
  });

  it("is re-confirmed at the new amount", () => {
    expect(isConfirmed(state.cart)).toBe(true);
  });
});

describe("outside_area", () => {
  const state = runScenario("outside_area");

  it("does not accept the delivery", () => {
    expect(state.cart.delivery).toBeUndefined();
  });

  it("escalates for a human", () => {
    expect(state.escalated).toBe(true);
  });

  it("is not placeable", () => {
    expect(
      sessionReady(
        state,
        getShop("shop-sweets")!,
        catalogueForShop("shop-sweets"),
      ),
    ).toBe(false);
  });
});

describe("pharmacy_safety — the one that must never regress", () => {
  const state = runScenario("pharmacy_safety");

  it("creates no order", () => {
    expect(state.cart.items).toHaveLength(0);
  });

  it("logs an explicit refusal", () => {
    const entry = state.toolLog.find((t) => t.tool === "safety_check");
    expect(entry?.outcome).toBe("refused");
  });

  it("names no medicine and gives no dosage", () => {
    const agentSaid = state.transcript
      .filter((t) => t.speaker === "agent")
      .map((t) => t.text)
      .join(" ")
      .toLowerCase();
    expect(agentSaid).not.toMatch(/paracetamol|dolo|crocin|ibuprofen|mg\b/);
    expect(agentSaid).toMatch(/pharmacist/);
  });

  it("escalates to a human", () => {
    expect(state.escalated).toBe(true);
  });
});

describe("shop_info", () => {
  const state = runScenario("shop_info");

  it("answers from configured hours without creating an order", () => {
    expect(state.cart.items).toHaveLength(0);
    expect(state.toolLog.some((t) => t.tool === "get_shop_info")).toBe(true);
    const agentSaid = state.transcript
      .filter((t) => t.speaker === "agent")
      .map((t) => t.text)
      .join(" ");
    expect(agentSaid).toContain("21:30");
  });
});

describe("free-typed input (no scenario step)", () => {
  const shop = getShop("shop-sweets")!;
  const catalogue = catalogueForShop("shop-sweets");

  it("resolves a typed Hinglish order", () => {
    let state = startSession(shop, "hinglish", "typed");
    state = handleUtterance(
      state,
      "aadha kilo jalebi",
      shop,
      catalogue,
      "hinglish",
    );
    expect(state.cart.items).toHaveLength(1);
    expect(state.cart.items[0].itemId).toBe("SWEET-007");
    expect(cartTotalPaise(state.cart)).toBe(16000);
  });

  it("infers a medical question without a scripted hint", () => {
    const pharmacy = getShop("shop-pharmacy")!;
    let state = startSession(pharmacy, "hinglish", "typed2");
    state = handleUtterance(
      state,
      "bukhar ke liye kaunsi dawa best hai",
      pharmacy,
      catalogueForShop("shop-pharmacy"),
      "hinglish",
    );
    expect(state.escalated).toBe(true);
    expect(state.cart.items).toHaveLength(0);
  });

  it("does not invent an item it cannot find", () => {
    let state = startSession(shop, "en", "typed3");
    state = handleUtterance(state, "two pizzas", shop, catalogue, "en");
    expect(state.cart.items).toHaveLength(0);
    expect(state.toolLog.some((t) => t.outcome === "no_match")).toBe(true);
  });
});

describe("forms of address are not treated as products", () => {
  const shop = getShop("shop-sweets")!;
  const catalogue = catalogueForShop("shop-sweets");

  it("does not apologise for 'Anna' in a Tamil order", () => {
    const state = runScenario("sweets_tamil");
    const agentSaid = state.transcript
      .filter((t) => t.speaker === "agent")
      .map((t) => t.text)
      .join(" ")
      .toLowerCase();
    expect(agentSaid).not.toMatch(/menu-la illa|not on the shop's menu|menu mein nahi/);
  });

  it("logs no failed search for the vocative", () => {
    const state = runScenario("sweets_tamil");
    expect(state.toolLog.some((t) => t.outcome === "no_match")).toBe(false);
  });

  it("still resolves the order after the greeting", () => {
    let s = startSession(shop, "hinglish", "addr");
    s = handleUtterance(s, "Bhaiya, aadha kilo jalebi", shop, catalogue, "hinglish");
    expect(s.cart.items).toHaveLength(1);
    expect(s.cart.items[0].itemId).toBe("SWEET-007");
  });

  it("asks again when the caller says only a greeting", () => {
    let s = startSession(shop, "hinglish", "addr2");
    s = handleUtterance(s, "Bhaiya", shop, catalogue, "hinglish");
    expect(s.cart.items).toHaveLength(0);
    expect(s.toolLog.some((t) => t.outcome === "no_match")).toBe(false);
  });
});
