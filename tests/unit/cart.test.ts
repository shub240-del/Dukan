/**
 * Cart engine tests.
 *
 * Covers the numbered scenarios in spec §92 that Phase 1 can reach:
 * tests 1-12 plus the reliability cases around confirmation and price drift.
 */

import { describe, it, expect } from "vitest";
import {
  createCart,
  addItem,
  removeItem,
  updateItemQuantity,
  confirmCart,
  setDelivery,
  validateCart,
  cartTotalPaise,
  isConfirmed,
  detectPriceDrift,
  type CartResult,
} from "@/features/cart/engine";
import {
  SWEETS_CATALOGUE,
  WATER_CATALOGUE,
  PHARMACY_CATALOGUE,
} from "@/data/demo-catalogue";
import { getShop } from "@/data/demo-shops";
import { formatPaise } from "@/lib/money";
import type { Cart } from "@/types";

const sweetsShop = getShop("shop-sweets")!;
const waterShop = getShop("shop-water")!;

/** Unwrap a successful result or fail loudly with the error code. */
function ok(result: CartResult): Cart {
  if (!result.ok) {
    throw new Error(`expected success, got ${result.code}: ${result.message}`);
  }
  return result.cart;
}

describe("Test 1 — two water cans", () => {
  it("totals Rs 100", () => {
    let cart = createCart("shop-water", "s1");
    cart = ok(
      addItem({
        cart,
        catalogue: WATER_CATALOGUE,
        query: "thanni can",
        quantity: "rendu",
      }),
    );
    expect(cartTotalPaise(cart)).toBe(10000);
    expect(formatPaise(cartTotalPaise(cart))).toBe("₹100");
  });
});

describe("Test 2 — fractional sweets order", () => {
  it("totals Rs 560 for kaal kilo Mysore Pak + arai kilo Kaju Katli", () => {
    let cart = createCart("shop-sweets", "s2");
    cart = ok(
      addItem({
        cart,
        catalogue: SWEETS_CATALOGUE,
        itemId: "SWEET-001",
        quantity: "kaal kilo",
      }),
    );
    cart = ok(
      addItem({
        cart,
        catalogue: SWEETS_CATALOGUE,
        itemId: "SWEET-002",
        quantity: "arai kilo",
      }),
    );

    expect(cart.items).toHaveLength(2);
    expect(cart.items[0].lineTotalPaise).toBe(16000);
    expect(cart.items[1].lineTotalPaise).toBe(40000);
    expect(cartTotalPaise(cart)).toBe(56000);
    expect(formatPaise(cartTotalPaise(cart))).toBe("₹560");
  });
});

describe("Test 3 — half kilo Mysore Pak", () => {
  it("totals Rs 320", () => {
    let cart = createCart("shop-sweets", "s3");
    cart = ok(
      addItem({
        cart,
        catalogue: SWEETS_CATALOGUE,
        itemId: "SWEET-001",
        quantity: "aadha kilo",
      }),
    );
    expect(cartTotalPaise(cart)).toBe(32000);
  });
});

describe("Test 4 — 2 gulab jamun and 3 samosas", () => {
  it("totals Rs 120", () => {
    let cart = createCart("shop-sweets", "s4");
    cart = ok(
      addItem({
        cart, catalogue: SWEETS_CATALOGUE, itemId: "SWEET-008", quantity: 2,
      }),
    );
    cart = ok(
      addItem({
        cart, catalogue: SWEETS_CATALOGUE, itemId: "SNACK-001", quantity: 3,
      }),
    );
    expect(cartTotalPaise(cart)).toBe(12000);
  });
});

describe("Test 5 — one kilogram Jalebi", () => {
  it("totals Rs 320", () => {
    let cart = createCart("shop-sweets", "s5");
    cart = ok(
      addItem({
        cart, catalogue: SWEETS_CATALOGUE, itemId: "SWEET-007", quantity: 1,
      }),
    );
    expect(cartTotalPaise(cart)).toBe(32000);
  });
});

describe("Test 6 — customer reduces the quantity mid-call", () => {
  it("recalculates to Rs 200 and invalidates the old confirmation", () => {
    let cart = createCart("shop-sweets", "s6");
    cart = ok(
      addItem({
        cart,
        catalogue: SWEETS_CATALOGUE,
        itemId: "SWEET-002",
        quantity: "aadha kilo",
      }),
    );
    expect(cartTotalPaise(cart)).toBe(40000);

    cart = ok(confirmCart(cart));
    expect(isConfirmed(cart)).toBe(true);

    // "Nahi, quarter kilo kar do."
    cart = ok(
      updateItemQuantity(cart, SWEETS_CATALOGUE, "SWEET-002", "kaal kilo"),
    );

    expect(cartTotalPaise(cart)).toBe(20000);
    // The critical bit: the earlier confirmation must not carry over.
    expect(isConfirmed(cart)).toBe(false);
  });
});

describe("Test 7 — customer removes an item", () => {
  it("recalculates the cart", () => {
    let cart = createCart("shop-sweets", "s7");
    cart = ok(
      addItem({
        cart, catalogue: SWEETS_CATALOGUE, itemId: "SWEET-001", quantity: 0.25,
      }),
    );
    cart = ok(
      addItem({
        cart, catalogue: SWEETS_CATALOGUE, itemId: "SWEET-002", quantity: 0.5,
      }),
    );
    expect(cartTotalPaise(cart)).toBe(56000);

    cart = ok(removeItem(cart, "SWEET-002"));
    expect(cart.items).toHaveLength(1);
    expect(cartTotalPaise(cart)).toBe(16000);
  });

  it("refuses to remove something that was never ordered", () => {
    const cart = createCart("shop-sweets", "s7b");
    const r = removeItem(cart, "SWEET-999");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe("item_not_found");
  });
});

describe("Test 8 — out-of-stock product", () => {
  it("does not add Rasmalai and says it is unavailable", () => {
    const cart = createCart("shop-sweets", "s8");
    const r = addItem({
      cart, catalogue: SWEETS_CATALOGUE, query: "rasmalai", quantity: 2,
    });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.code).toBe("out_of_stock");
      expect(r.message).toContain("Rasmalai");
    }
    expect(cart.items).toHaveLength(0);
  });
});

describe("Test 9 — ambiguous product", () => {
  it("asks instead of picking one of the two kaju items", () => {
    const cart = createCart("shop-sweets", "s9");
    const r = addItem({
      cart, catalogue: SWEETS_CATALOGUE, query: "kaju", quantity: "aadha kilo",
    });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.code).toBe("ambiguous_item");
      expect(r.candidates?.map((c) => c.itemId)).toEqual(
        expect.arrayContaining(["SWEET-002", "SWEET-003"]),
      );
    }
  });
});

describe("Test 10 — unsupported delivery area", () => {
  it("refuses silently accepting an out-of-area delivery", () => {
    let cart = createCart("shop-sweets", "s10");
    cart = ok(
      addItem({
        cart, catalogue: SWEETS_CATALOGUE, itemId: "SWEET-001", quantity: 0.5,
      }),
    );
    const r = setDelivery(cart, sweetsShop, {
      type: "delivery",
      addressText: "Velachery, 3rd cross street",
    });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe("delivery_area_unsupported");
  });

  it("accepts an address inside the served area", () => {
    let cart = createCart("shop-water", "s10b");
    cart = ok(
      addItem({
        cart, catalogue: WATER_CATALOGUE, itemId: "WATER-001", quantity: 2,
      }),
    );
    const r = setDelivery(cart, waterShop, {
      type: "delivery",
      customerName: "Rahul Verma",
      addressText: "Anna Nagar 5th street",
      landmark: "temple pakkathula",
    });
    expect(r.ok).toBe(true);
  });

  it("accepts pickup with no address at all", () => {
    let cart = createCart("shop-sweets", "s10c");
    cart = ok(
      addItem({
        cart, catalogue: SWEETS_CATALOGUE, itemId: "SWEET-001", quantity: 0.5,
      }),
    );
    expect(setDelivery(cart, sweetsShop, { type: "pickup" }).ok).toBe(true);
  });
});

describe("Test 12 — price changes after the item was added", () => {
  it("keeps the price the customer was quoted", () => {
    let cart = createCart("shop-sweets", "s12");
    cart = ok(
      addItem({
        cart, catalogue: SWEETS_CATALOGUE, itemId: "SWEET-001", quantity: 0.25,
      }),
    );
    expect(cart.items[0].unitPricePaise).toBe(64000);
    expect(cartTotalPaise(cart)).toBe(16000);

    // The owner edits the sheet mid-call: Rs 640/kg -> Rs 700/kg.
    const repriced = SWEETS_CATALOGUE.map((i) =>
      i.itemId === "SWEET-001" ? { ...i, pricePaise: 70000, version: 2 } : i,
    );

    // The quoted total must not move under the customer.
    expect(cartTotalPaise(cart)).toBe(16000);

    // But the owner must be told.
    const drift = detectPriceDrift(cart, repriced);
    expect(drift).toHaveLength(1);
    expect(drift[0]).toMatchObject({
      itemName: "Mysore Pak",
      quotedPaise: 64000,
      currentPaise: 70000,
    });
  });
});

describe("confirmation discipline", () => {
  it("refuses to confirm an empty cart", () => {
    const r = confirmCart(createCart("shop-sweets", "c1"));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe("empty_cart");
  });

  it("invalidates confirmation when a new item is added", () => {
    let cart = createCart("shop-sweets", "c2");
    cart = ok(
      addItem({
        cart, catalogue: SWEETS_CATALOGUE, itemId: "SWEET-001", quantity: 0.25,
      }),
    );
    cart = ok(confirmCart(cart));
    expect(isConfirmed(cart)).toBe(true);

    cart = ok(
      addItem({
        cart, catalogue: SWEETS_CATALOGUE, itemId: "SWEET-007", quantity: 0.25,
      }),
    );
    expect(isConfirmed(cart)).toBe(false);
  });

  it("invalidates confirmation when delivery details change", () => {
    let cart = createCart("shop-water", "c3");
    cart = ok(
      addItem({
        cart, catalogue: WATER_CATALOGUE, itemId: "WATER-001", quantity: 2,
      }),
    );
    cart = ok(confirmCart(cart));
    cart = ok(setDelivery(cart, waterShop, { type: "pickup" }));
    expect(isConfirmed(cart)).toBe(false);
  });
});

describe("validateCart", () => {
  it("blocks an unconfirmed cart from becoming an order", () => {
    let cart = createCart("shop-water", "v1");
    cart = ok(
      addItem({
        cart, catalogue: WATER_CATALOGUE, itemId: "WATER-001", quantity: 2,
      }),
    );
    cart = ok(setDelivery(cart, waterShop, { type: "pickup" }));

    const report = validateCart(cart, waterShop, WATER_CATALOGUE);
    expect(report.valid).toBe(false);
    expect(report.issues.map((i) => i.code)).toContain("not_confirmed");
  });

  it("passes a complete, confirmed cart", () => {
    let cart = createCart("shop-water", "v2");
    cart = ok(
      addItem({
        cart, catalogue: WATER_CATALOGUE, itemId: "WATER-001", quantity: 2,
      }),
    );
    cart = ok(setDelivery(cart, waterShop, { type: "pickup" }));
    cart = ok(confirmCart(cart));

    const report = validateCart(cart, waterShop, WATER_CATALOGUE);
    expect(report.valid).toBe(true);
    expect(report.totalPaise).toBe(10000);
    expect(report.safetyFlags).toHaveLength(0);
  });

  it("catches an item that sold out between adding and placing", () => {
    let cart = createCart("shop-sweets", "v3");
    cart = ok(
      addItem({
        cart, catalogue: SWEETS_CATALOGUE, itemId: "SWEET-001", quantity: 0.5,
      }),
    );
    cart = ok(setDelivery(cart, sweetsShop, { type: "pickup" }));
    cart = ok(confirmCart(cart));

    const soldOut = SWEETS_CATALOGUE.map((i) =>
      i.itemId === "SWEET-001" ? { ...i, inStock: false } : i,
    );
    const report = validateCart(cart, sweetsShop, soldOut);
    expect(report.valid).toBe(false);
    expect(report.issues.map((i) => i.code)).toContain("out_of_stock");
  });

  it("flags a prescription item for human review", () => {
    const pharmacyShop = getShop("shop-pharmacy")!;
    let cart = createCart("shop-pharmacy", "v4");
    cart = ok(
      addItem({
        cart,
        catalogue: PHARMACY_CATALOGUE,
        itemId: "PHARMA-RX-001",
        quantity: 1,
      }),
    );
    cart = ok(setDelivery(cart, pharmacyShop, { type: "pickup" }));
    cart = ok(confirmCart(cart));

    const report = validateCart(cart, pharmacyShop, PHARMACY_CATALOGUE);
    expect(report.safetyFlags).toContain("prescription_required");
  });

  it("flags an order below the shop's minimum", () => {
    let cart = createCart("shop-sweets", "v5");
    // One samosa at Rs 20, against a Rs 100 minimum.
    cart = ok(
      addItem({
        cart, catalogue: SWEETS_CATALOGUE, itemId: "SNACK-001", quantity: 1,
      }),
    );
    cart = ok(setDelivery(cart, sweetsShop, { type: "pickup" }));
    cart = ok(confirmCart(cart));

    const report = validateCart(cart, sweetsShop, SWEETS_CATALOGUE);
    expect(report.valid).toBe(false);
    expect(report.safetyFlags).toContain("below_minimum_order");
  });
});
