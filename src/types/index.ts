/**
 * Core domain types for DukaanLine AI.
 *
 * Money is ALWAYS integer paise. Never a float, never a string, never a
 * number the language model produced. See src/lib/money.
 */

export type ShopType = "sweets" | "water" | "grocery" | "pharmacy";

export type LanguageCode = "ta" | "hi" | "hinglish" | "en";

/** Units a catalogue item can be sold in. */
export type Unit = "kg" | "piece" | "can" | "bottle" | "pack" | "strip" | "sachet" | "roll";

/** Units measured by weight, where fractional quantities are legitimate. */
export const WEIGHT_UNITS: readonly Unit[] = ["kg"] as const;

/** Units sold only as whole things. 0.5 cans is not a thing. */
export const DISCRETE_UNITS: readonly Unit[] = [
  "piece",
  "can",
  "bottle",
  "pack",
  "strip",
  "sachet",
  "roll",
] as const;

export interface MenuItem {
  /** Stable business identity, e.g. SWEET-001. Never the sheet row number. */
  itemId: string;
  shopId: string;
  name: string;
  category: string;
  /** Regional / romanised / colloquial names that map to this item. */
  aliases: string[];
  unit: Unit;
  /** Integer paise per one `unit`. 640 rupees per kg => 64000. */
  pricePaise: number;
  inStock: boolean;
  needsPrescription: boolean;
  /** Smallest sellable increment, in the item's unit. 0.25 for kg sweets. */
  quantityStep: number;
  /** Upper bound before the order is flagged for owner review. */
  maxQuantity: number;
  active: boolean;
  /** Bumped on every catalogue sync that changes this item. */
  version: number;
  updatedAt: string;
}

export interface Shop {
  shopId: string;
  name: string;
  type: ShopType;
  ownerName: string;
  locality: string;
  city: string;
  defaultLanguage: LanguageCode;
  supportedLanguages: LanguageCode[];
  greeting: Partial<Record<LanguageCode, string>>;
  deliveryAreas: string[];
  minOrderPaise: number;
  openHours: { open: string; close: string };
  timezone: string;
  catalogueVersion: number;
}

export interface Customer {
  customerId: string;
  shopId: string;
  /** E.164-ish normalised. Masked in every table view. */
  phoneNormalized: string;
  name: string;
  preferredLanguage: LanguageCode;
  createdAt: string;
}

/** A line in a cart. Prices are SNAPSHOTTED at add time (spec §49). */
export interface CartItem {
  itemId: string;
  itemName: string;
  /** Quantity as spoken, in `unit`. 0.25 for kaal kilo. */
  quantity: number;
  unit: Unit;
  /** Price per unit at the moment this line was added. */
  unitPricePaise: number;
  /** quantity * unitPricePaise, rounded by the documented policy. */
  lineTotalPaise: number;
  catalogueVersion: number;
  prescriptionFlag: boolean;
}

export type OrderType = "pickup" | "delivery";

export interface DeliveryDetails {
  type: OrderType;
  customerName?: string;
  addressText?: string;
  landmark?: string;
}

export interface Cart {
  cartId: string;
  shopId: string;
  sessionId: string;
  items: CartItem[];
  delivery?: DeliveryDetails;
  /** Incremented on every material change. Invalidates confirmation. */
  version: number;
  /** The cart version the customer verbally confirmed, if any. */
  confirmedVersion?: number;
  createdAt: string;
}

export type OrderStatus = "new" | "accepted" | "callback" | "cancelled" | "done";

export type SafetyFlag =
  | "prescription_required"
  | "unusual_quantity"
  | "ambiguous_delivery"
  | "outside_delivery_area"
  | "below_minimum_order"
  | "after_hours";

export interface Order {
  orderId: string;
  shopId: string;
  customerId?: string;
  callId?: string;
  callerPhone: string;
  customerName: string;
  type: OrderType;
  addressText?: string;
  landmark?: string;
  items: CartItem[];
  totalPaise: number;
  status: OrderStatus;
  language: LanguageCode;
  customerConfirmedAt?: string;
  ownerAcceptedAt?: string;
  source: "voice" | "manual" | "demo";
  safetyFlags: SafetyFlag[];
  catalogueVersion: number;
  idempotencyKey: string;
  createdAt: string;
  updatedAt: string;
}

export type CallOutcome =
  | "order_captured"
  | "callback_required"
  | "no_order"
  | "transferred"
  | "active";

export interface ToolLogEntry {
  at: string;
  tool: string;
  input: Record<string, unknown>;
  outcome: string;
  /** Human-readable reason, surfaced in "Why did the agent do this?" (§87). */
  reason?: string;
}

export interface Call {
  callId: string;
  shopId: string;
  callerPhone: string;
  language: LanguageCode;
  startedAt: string;
  endedAt?: string;
  transcript: TranscriptTurn[];
  toolLog: ToolLogEntry[];
  outcome: CallOutcome;
  orderId?: string;
  /** Never claim "live" unless a verified provider handled this call. */
  mode: "simulated" | "live";
}

export interface TranscriptTurn {
  speaker: "customer" | "agent";
  text: string;
  at: string;
}

export type IntegrationStatus =
  | "live"
  | "simulated"
  | "not_configured"
  | "error";

export interface IntegrationState {
  key: string;
  name: string;
  purpose: string;
  status: IntegrationStatus;
  lastOkAt?: string;
  lastError?: string;
}
