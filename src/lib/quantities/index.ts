/**
 * Quantity normalization (spec §52).
 *
 * Indian customers do not say "0.25 kilograms". They say "kaal kilo" in Tamil
 * or "pauna kilo" in Hindi. This module turns spoken quantity phrases into
 * validated numbers, and REFUSES to guess when the phrase does not fit the
 * item's unit.
 *
 * The rule that matters: never accept 0.5 cans.
 */

import { DISCRETE_UNITS, type Unit } from "@/types";

export interface NormalizedQuantity {
  ok: true;
  /** Quantity in the item's own unit. */
  quantity: number;
  /** What we matched on, for the tool log and the "why" panel. */
  matchedPhrase: string;
}

export interface QuantityProblem {
  ok: false;
  reason:
    | "not_understood"
    | "fractional_discrete_unit"
    | "below_step"
    | "not_a_step_multiple"
    | "exceeds_max"
    | "non_positive";
  /** A sentence the agent can say to the customer, in English. */
  message: string;
  /** The value we parsed, when we parsed one. */
  parsed?: number;
}

export type QuantityResult = NormalizedQuantity | QuantityProblem;

/**
 * Fractional words. Keys are matched after lowercasing and collapsing spaces.
 * Tamil: kaal = 1/4, arai = 1/2, mukkal = 3/4
 * Hindi: pav/paav = 1/4, aadha/adha = 1/2, pauna = 3/4, sawa = 1.25,
 *        dedh = 1.5, dhai/dhaai = 2.5
 */
const FRACTION_WORDS: Record<string, number> = {
  kaal: 0.25,
  kal: 0.25,
  pav: 0.25,
  paav: 0.25,
  quarter: 0.25,
  arai: 0.5,
  aarai: 0.5,
  aadha: 0.5,
  adha: 0.5,
  aadhaa: 0.5,
  half: 0.5,
  mukkal: 0.75,
  pauna: 0.75,
  paune: 0.75,
  sawa: 1.25,
  dedh: 1.5,
  derh: 1.5,
  dhai: 2.5,
  dhaai: 2.5,
  adhai: 2.5,
};

/** Whole-number words across Tamil, Hindi and English. */
const NUMBER_WORDS: Record<string, number> = {
  // Tamil
  onnu: 1,
  oru: 1,
  rendu: 2,
  moonu: 3,
  moondru: 3,
  naalu: 4,
  anju: 5,
  aindhu: 5,
  // Hindi
  ek: 1,
  do: 2,
  teen: 3,
  char: 4,
  chaar: 4,
  paanch: 5,
  panch: 5,
  cheh: 6,
  chhe: 6,
  saat: 7,
  aath: 8,
  nau: 9,
  das: 10,
  dus: 10,
  // English
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
};

/** Unit words a customer might say, mapped to our canonical units. */
const UNIT_WORDS: Record<string, Unit> = {
  kilo: "kg",
  kilos: "kg",
  kg: "kg",
  kilogram: "kg",
  kilograms: "kg",
  can: "can",
  cans: "can",
  thanni: "can",
  piece: "piece",
  pieces: "piece",
  pcs: "piece",
  patta: "strip",
  patte: "strip",
  strip: "strip",
  strips: "strip",
  bottle: "bottle",
  bottles: "bottle",
  pack: "pack",
  packs: "pack",
  packet: "pack",
  sachet: "sachet",
  sachets: "sachet",
  roll: "roll",
  rolls: "roll",
};

function clean(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}\s.\/]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Extract the unit the customer named, if any. */
export function detectSpokenUnit(input: string): Unit | undefined {
  for (const token of clean(input).split(" ")) {
    const unit = UNIT_WORDS[token];
    if (unit) return unit;
  }
  return undefined;
}

/**
 * Parse a raw quantity out of a spoken phrase, without validating it against
 * any particular item. Returns undefined when nothing numeric was found.
 */
export function parseSpokenQuantity(
  input: string,
): { value: number; matched: string } | undefined {
  const text = clean(input);
  if (!text) return undefined;

  const tokens = text.split(" ");

  // "do aur aadha" style compounds are rare on the phone; handle the common
  // shapes: <fraction>, <number>, <number> <fraction>, <digits>, "1/2".
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];

    // Explicit fraction like 1/2 or 3/4
    const slash = /^(\d+)\/(\d+)$/.exec(token);
    if (slash) {
      const denom = Number(slash[2]);
      if (denom !== 0) {
        return { value: Number(slash[1]) / denom, matched: token };
      }
    }

    // Plain digits, possibly decimal
    if (/^\d+(\.\d+)?$/.test(token)) {
      return { value: Number(token), matched: token };
    }

    // Fraction word
    if (token in FRACTION_WORDS) {
      return { value: FRACTION_WORDS[token], matched: token };
    }

    // Number word, optionally followed by a fraction word ("do aadha" = 2.5)
    if (token in NUMBER_WORDS) {
      const base = NUMBER_WORDS[token];
      const next = tokens[i + 1];
      if (next && next in FRACTION_WORDS && FRACTION_WORDS[next] < 1) {
        return {
          value: base + FRACTION_WORDS[next],
          matched: `${token} ${next}`,
        };
      }
      return { value: base, matched: token };
    }
  }

  return undefined;
}

export interface NormalizeOptions {
  unit: Unit;
  quantityStep: number;
  maxQuantity: number;
}

/**
 * Normalize a spoken quantity against a specific catalogue item.
 *
 * This is where we refuse to be clever. If the customer says "half" about a
 * water can, we do not round to 1 and we do not sell 0.5 — we come back and
 * ask, because a wrong guess here becomes a wrong delivery.
 */
export function normalizeQuantity(
  input: string | number,
  opts: NormalizeOptions,
): QuantityResult {
  const { unit, quantityStep, maxQuantity } = opts;

  let value: number;
  let matchedPhrase: string;

  if (typeof input === "number") {
    value = input;
    matchedPhrase = String(input);
  } else {
    const parsed = parseSpokenQuantity(input);
    if (!parsed) {
      return {
        ok: false,
        reason: "not_understood",
        message: "I could not catch the quantity. How much would you like?",
      };
    }
    value = parsed.value;
    matchedPhrase = parsed.matched;
  }

  if (!Number.isFinite(value) || value <= 0) {
    return {
      ok: false,
      reason: "non_positive",
      message: "That quantity does not look right. How much would you like?",
      parsed: value,
    };
  }

  const isDiscrete = DISCRETE_UNITS.includes(unit);

  if (isDiscrete && !Number.isInteger(value)) {
    return {
      ok: false,
      reason: "fractional_discrete_unit",
      message: `This item is sold as whole ${unit}s. How many ${unit}s would you like?`,
      parsed: value,
    };
  }

  if (value < quantityStep) {
    return {
      ok: false,
      reason: "below_step",
      message: `The smallest quantity for this item is ${quantityStep} ${unit}.`,
      parsed: value,
    };
  }

  // Must be a whole multiple of the step. Work in integers to avoid 0.1+0.2.
  const scale = 1000;
  const scaledValue = Math.round(value * scale);
  const scaledStep = Math.round(quantityStep * scale);
  if (scaledStep > 0 && scaledValue % scaledStep !== 0) {
    return {
      ok: false,
      reason: "not_a_step_multiple",
      message: `This item is sold in steps of ${quantityStep} ${unit}.`,
      parsed: value,
    };
  }

  if (value > maxQuantity) {
    return {
      ok: false,
      reason: "exceeds_max",
      message: `That is a large order. The most I can take over the phone is ${maxQuantity} ${unit}. I can pass this to the shop owner instead.`,
      parsed: value,
    };
  }

  return { ok: true, quantity: value, matchedPhrase };
}
