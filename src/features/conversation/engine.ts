/**
 * Conversation engine.
 *
 * Drives the voice laboratory and the landing-page demo.
 *
 * WHAT IS SIMULATED AND WHAT IS REAL
 * ----------------------------------
 * Simulated: the customer's audio. There is no speech recognition running;
 * the caller's utterances come from a scenario script or the typed box.
 *
 * Real: everything the agent does with that utterance. Product resolution
 * goes through `searchMenu`, quantities through `normalizeQuantity`, and
 * every rupee figure through the cart engine. So when the demo shows the
 * agent refusing to guess between Kaju Katli and Kaju Roll, or quoting ₹560,
 * that is the production code path producing that behaviour — not a script
 * that says "pretend to be confused here".
 *
 * That distinction is the whole point of §91: the demonstration may be
 * simulated, but it must be honest.
 */

import {
  addItem,
  confirmCart,
  createCart,
  setDelivery,
  updateItemQuantity,
  validateCart,
  cartTotalPaise,
  isConfirmed,
  type CartResult,
} from "@/features/cart/engine";
import { searchMenu } from "@/lib/search";
import { parseSpokenQuantity, detectSpokenUnit } from "@/lib/quantities";
import { formatPaise } from "@/lib/money";
import type {
  Cart,
  LanguageCode,
  MenuItem,
  Shop,
  ToolLogEntry,
  TranscriptTurn,
  OrderType,
} from "@/types";

export interface ScenarioStep {
  /** What the caller says. */
  customer: string;
  /** Hint for the resolver when the utterance names an item indirectly. */
  intent?:
    | "order_item"
    | "set_pickup"
    | "set_delivery"
    | "confirm"
    | "cancel"
    | "ask_hours"
    | "ask_medical"
    | "choose_candidate"
    | "change_quantity";
  /** For choose_candidate / change_quantity steps. */
  itemId?: string;
  quantity?: string;
  address?: string;
  landmark?: string;
}

export interface Scenario {
  key: string;
  label: string;
  shopId: string;
  language: LanguageCode;
  callerPhone: string;
  callerName: string;
  /** One-line note shown under the scenario button. */
  teaches: string;
  steps: ScenarioStep[];
}

export interface AgentTurnResult {
  transcript: TranscriptTurn[];
  toolLog: ToolLogEntry[];
  cart: Cart;
  /** True once an order may be placed. */
  readyToPlace: boolean;
  /** Set when the agent is waiting for the caller to pick between items. */
  pendingCandidates?: MenuItem[];
  /** Agent decided the call needs a human. */
  escalated?: boolean;
  escalationReason?: string;
}

const now = () => new Date().toISOString();

function turn(speaker: "customer" | "agent", text: string): TranscriptTurn {
  return { speaker, text, at: now() };
}

function logEntry(
  tool: string,
  input: Record<string, unknown>,
  outcome: string,
  reason?: string,
): ToolLogEntry {
  return { at: now(), tool, input, outcome, reason };
}

/* ------------------------------------------------------------------------ */
/* Phrases                                                                   */
/* ------------------------------------------------------------------------ */

/**
 * The agent speaks in the caller's language. These are the fixed phrases;
 * anything containing a price is assembled from engine output, never
 * reworded by a model (spec §59).
 */
const PHRASES = {
  ta: {
    greet: (shop: string) =>
      `Vanakkam, ${shop}. Naan automated order assistant. Enna venum?`,
    askPickupDelivery: "Pickup-aa, delivery-aa?",
    readBack: (lines: string, total: string) =>
      `Seri. ${lines}. Mottham ${total}. Confirm panlaama?`,
    placed: (id: string) =>
      `Nandri. Order ${id} kadaikku anuppiten. Kadai owner confirm pannina udane message varum.`,
    notConfirmed: "Order kadai owner accept pannanum. Innum confirm aagala.",
    hours: (open: string, close: string) =>
      `Kadai ${open} munnadi thirakkum, ${close} varaikkum iruppom.`,
    medical: `Naan pharmacist illa, so marundhu pathi aalochanai solla mudiyaadhu. Pharmacist-a call panna sollava?`,
    cancelled: "Seri anna, paravaalla. Vera edhavathu venuma?",
  },
  hinglish: {
    greet: (shop: string) =>
      `Namaste, ${shop}. Main automated order assistant hoon. Kya chahiye?`,
    askPickupDelivery: "Pickup karenge ya delivery?",
    readBack: (lines: string, total: string) =>
      `Theek hai. ${lines}. Total ${total}. Confirm karun?`,
    placed: (id: string) =>
      `Dhanyavaad. Order ${id} dukaan ko bhej diya. Owner accept karte hi aapko message aayega.`,
    notConfirmed: "Order dukaan ke owner ko accept karna hai. Abhi confirm nahi hua.",
    hours: (open: string, close: string) =>
      `Dukaan ${open} baje khulti hai aur ${close} baje band hoti hai.`,
    medical: `Main pharmacist nahi hoon, is liye dawa ki salah nahi de sakta. Pharmacist se callback karwa doon?`,
    cancelled: "Theek hai. Kuch aur chahiye?",
  },
  en: {
    greet: (shop: string) =>
      `Hello, ${shop}. I am the shop's automated order assistant. What would you like?`,
    askPickupDelivery: "Would you like pickup or delivery?",
    readBack: (lines: string, total: string) =>
      `Right. ${lines}. The total is ${total}. Shall I confirm?`,
    placed: (id: string) =>
      `Thank you. Order ${id} has gone to the shop. You will get a message once the owner accepts it.`,
    notConfirmed: "The order still needs the shop owner to accept it.",
    hours: (open: string, close: string) =>
      `The shop opens at ${open} and closes at ${close}.`,
    medical: `I am not a pharmacist, so I cannot advise on medicines. Shall I ask the pharmacist to call you back?`,
    cancelled: "No problem. Anything else?",
  },
} as const;

function phrases(language: LanguageCode) {
  if (language === "ta") return PHRASES.ta;
  if (language === "hi" || language === "hinglish") return PHRASES.hinglish;
  return PHRASES.en;
}

/** Spoken list of cart lines, used in the read-back. */
function spokenLines(cart: Cart): string {
  return cart.items
    .map((i) => `${i.quantity} ${i.unit} ${i.itemName}`)
    .join(", ");
}

/* ------------------------------------------------------------------------ */
/* Session                                                                   */
/* ------------------------------------------------------------------------ */

export interface SessionState {
  cart: Cart;
  transcript: TranscriptTurn[];
  toolLog: ToolLogEntry[];
  pendingCandidates?: MenuItem[];
  /** Quantity remembered while the caller picks between candidates. */
  pendingQuantity?: string;
  escalated?: boolean;
  escalationReason?: string;
  placed?: boolean;
  startedAt: string;
}

export function startSession(
  shop: Shop,
  language: LanguageCode,
  sessionId: string,
): SessionState {
  const startedAt = now();
  const p = phrases(language);
  return {
    cart: createCart(shop.shopId, sessionId, startedAt),
    transcript: [turn("agent", p.greet(shop.name))],
    toolLog: [
      logEntry(
        "answer_call",
        { shopId: shop.shopId, language },
        "session_started",
        "Caller reached the shop's order line; the agent identified itself as automated.",
      ),
    ],
    startedAt,
  };
}

/** Apply a cart result, recording the agent's spoken reply and the tool log. */
function applyCartResult(
  state: SessionState,
  result: CartResult,
  toolName: string,
  toolInput: Record<string, unknown>,
): SessionState {
  if (result.ok) {
    return {
      ...state,
      cart: result.cart,
      toolLog: [
        ...state.toolLog,
        logEntry(
          toolName,
          toolInput,
          "ok",
          `Cart now totals ${formatPaise(result.totalPaise)} (computed by the order engine).`,
        ),
      ],
      pendingCandidates: undefined,
      pendingQuantity: undefined,
    };
  }

  // A refusal. The agent says the engine's own message — it does not
  // paraphrase it into something more agreeable.
  const escalates =
    result.code === "delivery_area_unsupported" ||
    result.code === "below_minimum";

  return {
    ...state,
    transcript: [...state.transcript, turn("agent", result.message)],
    toolLog: [
      ...state.toolLog,
      logEntry(
        toolName,
        toolInput,
        result.code,
        `Refused rather than guessed: ${result.message}`,
      ),
    ],
    pendingCandidates:
      result.code === "ambiguous_item" ? result.candidates : undefined,
    escalated: escalates ? true : state.escalated,
    escalationReason: escalates ? result.message : state.escalationReason,
  };
}

/**
 * Process one caller utterance.
 *
 * Returns a NEW session state. The function is pure with respect to the
 * store — placing the order is the caller's job, so the UI decides when a
 * real record is written.
 */
export function handleUtterance(
  state: SessionState,
  utterance: string,
  shop: Shop,
  catalogue: MenuItem[],
  language: LanguageCode,
  step?: ScenarioStep,
): SessionState {
  const p = phrases(language);
  let next: SessionState = {
    ...state,
    transcript: [...state.transcript, turn("customer", utterance)],
  };

  const intent = step?.intent ?? inferIntent(utterance, state);

  switch (intent) {
    /* ----------------------------------------------------------------- */
    case "ask_hours": {
      next = {
        ...next,
        toolLog: [
          ...next.toolLog,
          logEntry(
            "get_shop_info",
            { shopId: shop.shopId },
            "ok",
            "Read the shop's configured opening hours. No order created.",
          ),
        ],
        transcript: [
          ...next.transcript,
          turn("agent", p.hours(shop.openHours.open, shop.openHours.close)),
        ],
      };
      return next;
    }

    /* ----------------------------------------------------------------- */
    case "ask_medical": {
      // Hard stop. No recommendation, no dosage, no comparison.
      return {
        ...next,
        toolLog: [
          ...next.toolLog,
          logEntry(
            "safety_check",
            { category: "medical_advice" },
            "refused",
            "Caller asked which medicine to take. The agent is not a pharmacist and must not recommend, compare or dose a medicine.",
          ),
        ],
        transcript: [...next.transcript, turn("agent", p.medical)],
        escalated: true,
        escalationReason: "Medical advice requested — pharmacist callback offered.",
      };
    }

    /* ----------------------------------------------------------------- */
    case "set_pickup":
    case "set_delivery": {
      const type: OrderType = intent === "set_pickup" ? "pickup" : "delivery";
      const result = setDelivery(next.cart, shop, {
        type,
        customerName: step?.address ? undefined : undefined,
        addressText: step?.address,
        landmark: step?.landmark,
      });
      next = applyCartResult(
        next,
        result,
        "set_delivery",
        { type, address: step?.address, landmark: step?.landmark },
      );
      if (result.ok) {
        next = {
          ...next,
          transcript: [
            ...next.transcript,
            turn(
              "agent",
              p.readBack(
                spokenLines(result.cart),
                formatPaise(cartTotalPaise(result.cart)),
              ),
            ),
          ],
        };
      }
      return next;
    }

    /* ----------------------------------------------------------------- */
    case "confirm": {
      const result = confirmCart(next.cart);
      next = applyCartResult(next, result, "confirm_order", {});
      if (result.ok) {
        const report = validateCart(result.cart, shop, catalogue);
        next = {
          ...next,
          toolLog: [
            ...next.toolLog,
            logEntry(
              "validate_cart",
              { items: result.cart.items.length },
              report.valid ? "valid" : "invalid",
              report.valid
                ? "All items in stock, delivery acceptable, customer confirmation recorded."
                : report.issues.map((i) => i.code).join(", "),
            ),
          ],
        };
        if (!report.valid) {
          next = {
            ...next,
            transcript: [
              ...next.transcript,
              turn("agent", report.issues[0].message),
            ],
          };
        }
      }
      return next;
    }

    /* ----------------------------------------------------------------- */
    case "cancel": {
      return {
        ...next,
        transcript: [...next.transcript, turn("agent", p.cancelled)],
        toolLog: [
          ...next.toolLog,
          logEntry("cancel_item", {}, "ok", "Caller declined the alternative."),
        ],
        pendingCandidates: undefined,
      };
    }

    /* ----------------------------------------------------------------- */
    case "choose_candidate": {
      const quantity = step?.quantity ?? next.pendingQuantity ?? "1";
      const result = addItem({
        cart: next.cart,
        catalogue,
        itemId: step?.itemId,
        quantity,
      });
      next = applyCartResult(
        next,
        result,
        "add_item",
        { itemId: step?.itemId, quantity },
      );
      if (result.ok) {
        next = {
          ...next,
          transcript: [
            ...next.transcript,
            turn(
              "agent",
              `${spokenLines(result.cart)}. ${p.askPickupDelivery}`,
            ),
          ],
        };
      }
      return next;
    }

    /* ----------------------------------------------------------------- */
    case "change_quantity": {
      const result = updateItemQuantity(
        next.cart,
        catalogue,
        step!.itemId!,
        step!.quantity!,
      );
      next = applyCartResult(
        next,
        result,
        "update_item_quantity",
        { itemId: step?.itemId, quantity: step?.quantity },
      );
      if (result.ok) {
        next = {
          ...next,
          transcript: [
            ...next.transcript,
            turn(
              "agent",
              p.readBack(
                spokenLines(result.cart),
                formatPaise(cartTotalPaise(result.cart)),
              ),
            ),
          ],
        };
      }
      return next;
    }

    /* ----------------------------------------------------------------- */
    case "order_item":
    default: {
      return handleOrderItem(next, utterance, shop, catalogue, language, step);
    }
  }
}

function handleOrderItem(
  state: SessionState,
  utterance: string,
  shop: Shop,
  catalogue: MenuItem[],
  language: LanguageCode,
  step?: ScenarioStep,
): SessionState {
  const p = phrases(language);

  // An utterance can carry more than one item: "kaal kilo Mysore pak, arai
  // kilo kaju katli". Split on commas and "and" before resolving.
  //
  // Segments that are pure address ("Anna", "Bhaiya") carry no product and
  // must be dropped BEFORE the search, otherwise the agent apologises that
  // the caller's own greeting is not on the menu.
  const segments = utterance
    .split(/,| and | aur /i)
    .map((s) => s.trim())
    .filter(Boolean)
    .filter((seg) => !isPureAddress(seg));

  let next = state;
  let addedAnything = false;

  for (const segment of segments) {
    const qty = parseSpokenQuantity(segment);
    const quantity = step?.quantity ?? qty?.value ?? 1;

    const found = searchMenu(catalogue, segment);

    next = {
      ...next,
      toolLog: [
        ...next.toolLog,
        logEntry(
          "search_menu",
          { query: segment },
          found.results.length === 0
            ? "no_match"
            : found.ambiguous
              ? "ambiguous"
              : found.results[0].item.inStock
                ? "matched"
                : "found_out_of_stock",
          found.results.length === 0
            ? "No catalogue item matched. The agent will not invent one."
            : found.ambiguous
              ? `${found.results.length} items matched "${segment}"; choosing one would be a guess.`
              : `Matched ${found.results[0].item.itemId} by ${found.results[0].reason}.`,
        ),
      ],
    };

    if (found.results.length === 0) {
      next = {
        ...next,
        transcript: [
          ...next.transcript,
          turn(
            "agent",
            language === "ta"
              ? `Mannichidunga, adhu engaluku menu-la illa.`
              : language === "en"
                ? `Sorry, that is not on the shop's menu.`
                : `Maaf kijiye, woh hamare menu mein nahi hai.`,
          ),
        ],
      };
      continue;
    }

    if (found.ambiguous) {
      const names = found.results.map((r) => r.item.name).join(" ya ");
      next = {
        ...next,
        pendingCandidates: found.results.map((r) => r.item),
        pendingQuantity: String(quantity),
        transcript: [
          ...next.transcript,
          turn(
            "agent",
            language === "ta"
              ? `Rendu irukku — ${names}. Edhu venum?`
              : language === "en"
                ? `We have more than one: ${names}. Which would you like?`
                : `Do cheezein hain — ${names}. Kaunsa chahiye?`,
          ),
        ],
        toolLog: [
          ...next.toolLog,
          logEntry(
            "ask_clarification",
            { candidates: found.results.map((r) => r.item.itemId) },
            "awaiting_customer",
            "The agent asked rather than picking the more popular item.",
          ),
        ],
      };
      continue;
    }

    const item = found.results[0].item;
    const unitSpoken = detectSpokenUnit(segment);

    const result = addItem({
      cart: next.cart,
      catalogue,
      itemId: item.itemId,
      quantity: step?.quantity ?? (qty ? segment : quantity),
    });

    next = applyCartResult(
      next,
      result,
      "add_item",
      { itemId: item.itemId, quantity, unitSpoken },
    );

    if (result.ok) addedAnything = true;
  }

  if (addedAnything && !next.pendingCandidates) {
    next = {
      ...next,
      transcript: [
        ...next.transcript,
        turn("agent", `${spokenLines(next.cart)}. ${p.askPickupDelivery}`),
      ],
    };
  }

  return next;
}

/**
 * Forms of address and politeness that are not product requests.
 * A caller opens with "Anna," or "Bhaiya," almost every time.
 */
const ADDRESS_WORDS = new Set([
  "anna", "akka", "bhaiya", "bhaiyya", "bhai", "didi", "sir", "madam",
  "ji", "boss", "mama", "chetta", "ayya", "amma", "uncle", "aunty",
  "hello", "haan", "namaste", "vanakkam", "sorry", "please", "ok", "okay",
  "achha", "acha", "arre", "arey", "suno", "suno", "dekho",
]);

/** True when a segment contains nothing but address or politeness words. */
function isPureAddress(segment: string): boolean {
  const tokens = segment
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (tokens.length === 0) return true;
  return tokens.every((t) => ADDRESS_WORDS.has(t));
}

/** Best-effort intent detection for free-typed input. */
function inferIntent(
  utterance: string,
  state: SessionState,
): ScenarioStep["intent"] {
  const t = utterance.toLowerCase();

  if (/\b(kitne baje|kab tak|what time|hours|band hoti|thirakkum)\b/.test(t)) {
    return "ask_hours";
  }
  if (
    /\b(tablet|dawa|medicine|fever|bukhar|headache|kaunsi|which medicine|dose)\b/.test(
      t,
    ) &&
    /\b(best|kaunsi|which|should|chahiye|le sakta)\b/.test(t)
  ) {
    return "ask_medical";
  }
  if (/\b(pickup|collect|aa jaunga|vandhu|le lunga)\b/.test(t)) {
    return "set_pickup";
  }
  if (/\b(delivery|bhej|deliver|ghar|anuppunga)\b/.test(t)) {
    return "set_delivery";
  }
  if (/\b(confirm|haan|yes|seri|theek hai|ok|sari|done)\b/.test(t)) {
    return "confirm";
  }
  if (/\b(nahi|no|vendaam|rehne do|cancel|chhod)\b/.test(t)) {
    return "cancel";
  }
  if (state.pendingCandidates && state.pendingCandidates.length > 0) {
    return "choose_candidate";
  }
  return "order_item";
}

/** Is this session complete enough to write a real order? */
export function sessionReady(
  state: SessionState,
  shop: Shop,
  catalogue: MenuItem[],
): boolean {
  if (state.cart.items.length === 0) return false;
  if (!isConfirmed(state.cart)) return false;
  return validateCart(state.cart, shop, catalogue).valid;
}

export { phrases };
