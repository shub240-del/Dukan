/**
 * Cart engine (spec §53).
 *
 * Every price the customer hears comes from here. The language model may call
 * these functions, but it may never supply a price or a total — it asks, we
 * answer.
 *
 * Two invariants hold throughout:
 *
 *  1. PRICE SNAPSHOT. A line records the price at the moment it was added.
 *     If the Google Sheet changes mid-call, the quoted price stands. The
 *     customer heard a number; we honour it and flag it for the owner.
 *
 *  2. CONFIRMATION VERSIONING. Every material change bumps `version` and
 *     therefore invalidates any confirmation. You cannot confirm a cart and
 *     then quietly add to it.
 */

import { lineTotalPaise, sumPaise } from "@/lib/money";
import { normalizeQuantity } from "@/lib/quantities";
import { searchMenu } from "@/lib/search";
import type {
  Cart,
  CartItem,
  DeliveryDetails,
  MenuItem,
  SafetyFlag,
  Shop,
} from "@/types";

export type CartErrorCode =
  | "item_not_found"
  | "item_inactive"
  | "out_of_stock"
  | "ambiguous_item"
  | "invalid_quantity"
  | "empty_cart"
  | "not_confirmed"
  | "confirmation_stale"
  | "below_minimum"
  | "delivery_area_unsupported"
  | "missing_delivery_details";

export interface CartFailure {
  ok: false;
  code: CartErrorCode;
  /** Sentence the agent can say, in English. */
  message: string;
  /** Candidate items when the request was ambiguous. */
  candidates?: MenuItem[];
}

export interface CartSuccess {
  ok: true;
  cart: Cart;
  totalPaise: number;
}

export type CartResult = CartSuccess | CartFailure;

/**
 * Create a cart.
 *
 * `createdAt` is injectable rather than read from the ambient clock. Two
 * reasons: this module's whole contract is determinism, and a server-rendered
 * surface that calls `new Date()` during render is non-deterministic across
 * prerender and hydration.
 */
export function createCart(
  shopId: string,
  sessionId: string,
  createdAt: string = new Date().toISOString(),
): Cart {
  return {
    cartId: `cart-${sessionId}`,
    shopId,
    sessionId,
    items: [],
    version: 1,
    createdAt,
  };
}

/** Authoritative total. Nothing else is allowed to compute this. */
export function cartTotalPaise(cart: Cart): number {
  return sumPaise(cart.items.map((i) => i.lineTotalPaise));
}

/** A cart is only confirmed if the confirmed version is the CURRENT version. */
export function isConfirmed(cart: Cart): boolean {
  return cart.confirmedVersion !== undefined &&
    cart.confirmedVersion === cart.version;
}

function bump(cart: Cart, items: CartItem[]): Cart {
  return {
    ...cart,
    items,
    version: cart.version + 1,
    // Any material change drops the confirmation on the floor, by design.
    confirmedVersion: undefined,
  };
}

function success(cart: Cart): CartSuccess {
  return { ok: true, cart, totalPaise: cartTotalPaise(cart) };
}

export interface AddItemInput {
  cart: Cart;
  catalogue: MenuItem[];
  /** Either a resolved itemId, or a spoken query to resolve. */
  itemId?: string;
  query?: string;
  /** Spoken quantity phrase ("kaal kilo") or a number. */
  quantity: string | number;
}

/**
 * Add an item. Refuses, with a reason, rather than guessing:
 * ambiguous product, out of stock, or a quantity that does not fit the unit.
 */
export function addItem(input: AddItemInput): CartResult {
  const { cart, catalogue, itemId, query, quantity } = input;

  let item: MenuItem | undefined;

  if (itemId) {
    item = catalogue.find((i) => i.itemId === itemId);
    if (!item) {
      return {
        ok: false,
        code: "item_not_found",
        message: "I could not find that item on the shop's menu.",
      };
    }
  } else if (query) {
    const found = searchMenu(catalogue, query);
    if (found.results.length === 0) {
      return {
        ok: false,
        code: "item_not_found",
        message: `I could not find ${query} on the shop's menu.`,
      };
    }
    if (found.ambiguous) {
      return {
        ok: false,
        code: "ambiguous_item",
        message: `We have more than one item matching that. Which one would you like?`,
        candidates: found.results.map((r) => r.item),
      };
    }
    item = found.results[0].item;
  } else {
    return {
      ok: false,
      code: "item_not_found",
      message: "No item was specified.",
    };
  }

  if (!item.active) {
    return {
      ok: false,
      code: "item_inactive",
      message: `${item.name} is not on the menu right now.`,
    };
  }

  // Out of stock is stated plainly, never hidden and never substituted.
  if (!item.inStock) {
    return {
      ok: false,
      code: "out_of_stock",
      message: `${item.name} is not available today.`,
      candidates: [item],
    };
  }

  const qty = normalizeQuantity(quantity, {
    unit: item.unit,
    quantityStep: item.quantityStep,
    maxQuantity: item.maxQuantity,
  });

  if (!qty.ok) {
    return { ok: false, code: "invalid_quantity", message: qty.message };
  }

  const existingIndex = cart.items.findIndex((i) => i.itemId === item!.itemId);
  const line: CartItem = {
    itemId: item.itemId,
    itemName: item.name,
    quantity: qty.quantity,
    unit: item.unit,
    // SNAPSHOT: price frozen at add time.
    unitPricePaise: item.pricePaise,
    lineTotalPaise: lineTotalPaise(item.pricePaise, qty.quantity),
    catalogueVersion: item.version,
    prescriptionFlag: item.needsPrescription,
  };

  const items = [...cart.items];
  if (existingIndex >= 0) items[existingIndex] = line;
  else items.push(line);

  return success(bump(cart, items));
}

export function removeItem(cart: Cart, itemId: string): CartResult {
  const items = cart.items.filter((i) => i.itemId !== itemId);
  if (items.length === cart.items.length) {
    return {
      ok: false,
      code: "item_not_found",
      message: "That item is not in the order.",
    };
  }
  return success(bump(cart, items));
}

/**
 * Change a line's quantity.
 *
 * Keeps the ORIGINAL snapshotted unit price — the customer is adjusting the
 * order they were already quoted, not starting a new negotiation.
 */
export function updateItemQuantity(
  cart: Cart,
  catalogue: MenuItem[],
  itemId: string,
  quantity: string | number,
): CartResult {
  const index = cart.items.findIndex((i) => i.itemId === itemId);
  if (index < 0) {
    return {
      ok: false,
      code: "item_not_found",
      message: "That item is not in the order.",
    };
  }

  const menuItem = catalogue.find((i) => i.itemId === itemId);
  if (!menuItem) {
    return {
      ok: false,
      code: "item_not_found",
      message: "That item is no longer on the menu.",
    };
  }

  const qty = normalizeQuantity(quantity, {
    unit: menuItem.unit,
    quantityStep: menuItem.quantityStep,
    maxQuantity: menuItem.maxQuantity,
  });
  if (!qty.ok) {
    return { ok: false, code: "invalid_quantity", message: qty.message };
  }

  const existing = cart.items[index];
  const items = [...cart.items];
  items[index] = {
    ...existing,
    quantity: qty.quantity,
    lineTotalPaise: lineTotalPaise(existing.unitPricePaise, qty.quantity),
  };

  return success(bump(cart, items));
}

export function clearCart(cart: Cart): CartResult {
  return success(bump(cart, []));
}

export function setDelivery(
  cart: Cart,
  shop: Shop,
  delivery: DeliveryDetails,
): CartResult {
  if (delivery.type === "delivery") {
    if (!delivery.addressText && !delivery.landmark) {
      return {
        ok: false,
        code: "missing_delivery_details",
        message: "Could you tell me the address or a nearby landmark?",
      };
    }
    const haystack = `${delivery.addressText ?? ""} ${delivery.landmark ?? ""}`
      .toLowerCase();
    const served = shop.deliveryAreas.some((area) =>
      haystack.includes(area.toLowerCase()),
    );
    if (!served) {
      return {
        ok: false,
        code: "delivery_area_unsupported",
        message: `The shop does not deliver to that area right now. I can arrange pickup, or ask the owner to call you back.`,
      };
    }
  }

  // Delivery details are material: bump the version, drop any confirmation.
  const next = bump(cart, cart.items);
  return success({ ...next, delivery });
}

/** Record that the customer verbally confirmed THIS version of the cart. */
export function confirmCart(cart: Cart): CartResult {
  if (cart.items.length === 0) {
    return {
      ok: false,
      code: "empty_cart",
      message: "There is nothing in the order yet.",
    };
  }
  return success({ ...cart, confirmedVersion: cart.version });
}

export interface ValidationReport {
  valid: boolean;
  issues: CartFailure[];
  safetyFlags: SafetyFlag[];
  totalPaise: number;
}

/**
 * Validate a cart before it may become an order.
 * Re-checks the live catalogue: an item can sell out mid-call.
 */
export function validateCart(
  cart: Cart,
  shop: Shop,
  catalogue: MenuItem[],
): ValidationReport {
  const issues: CartFailure[] = [];
  const safetyFlags: SafetyFlag[] = [];
  const total = cartTotalPaise(cart);

  if (cart.items.length === 0) {
    issues.push({
      ok: false,
      code: "empty_cart",
      message: "There is nothing in the order yet.",
    });
  }

  for (const line of cart.items) {
    const current = catalogue.find((i) => i.itemId === line.itemId);
    if (!current || !current.active) {
      issues.push({
        ok: false,
        code: "item_not_found",
        message: `${line.itemName} is no longer on the menu.`,
      });
      continue;
    }
    if (!current.inStock) {
      issues.push({
        ok: false,
        code: "out_of_stock",
        message: `${line.itemName} has just gone out of stock.`,
      });
    }
    if (current.needsPrescription) {
      safetyFlags.push("prescription_required");
    }
    if (line.quantity > current.maxQuantity) {
      safetyFlags.push("unusual_quantity");
    }
  }

  if (cart.items.length > 0 && total < shop.minOrderPaise) {
    issues.push({
      ok: false,
      code: "below_minimum",
      message: `The shop's minimum order is not met yet.`,
    });
    safetyFlags.push("below_minimum_order");
  }

  if (!cart.delivery) {
    issues.push({
      ok: false,
      code: "missing_delivery_details",
      message: "Would you like pickup or delivery?",
    });
  } else if (cart.delivery.type === "delivery" && !cart.delivery.addressText) {
    safetyFlags.push("ambiguous_delivery");
  }

  if (!isConfirmed(cart)) {
    issues.push({
      ok: false,
      code: cart.confirmedVersion === undefined
        ? "not_confirmed"
        : "confirmation_stale",
      message: "I need to read the order back and get your confirmation.",
    });
  }

  return {
    valid: issues.length === 0,
    issues,
    safetyFlags: [...new Set(safetyFlags)],
    totalPaise: total,
  };
}

/**
 * Compare a cart's snapshotted prices against the live catalogue.
 * Used to put an honest note in the owner's order detail (spec §49).
 */
export function detectPriceDrift(
  cart: Cart,
  catalogue: MenuItem[],
): Array<{ itemName: string; quotedPaise: number; currentPaise: number }> {
  const drift: Array<{
    itemName: string;
    quotedPaise: number;
    currentPaise: number;
  }> = [];
  for (const line of cart.items) {
    const current = catalogue.find((i) => i.itemId === line.itemId);
    if (current && current.pricePaise !== line.unitPricePaise) {
      drift.push({
        itemName: line.itemName,
        quotedPaise: line.unitPricePaise,
        currentPaise: current.pricePaise,
      });
    }
  }
  return drift;
}
