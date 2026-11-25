import { describe, it, expect } from "vitest";
import {
  normalizeQuantity,
  parseSpokenQuantity,
  detectSpokenUnit,
} from "@/lib/quantities";

const KG = { unit: "kg" as const, quantityStep: 0.25, maxQuantity: 10 };
const CAN = { unit: "can" as const, quantityStep: 1, maxQuantity: 20 };
const STRIP = { unit: "strip" as const, quantityStep: 1, maxQuantity: 5 };

describe("parseSpokenQuantity", () => {
  it("parses the spec's Tamil fractions", () => {
    expect(parseSpokenQuantity("kaal kilo")?.value).toBe(0.25);
    expect(parseSpokenQuantity("arai kilo")?.value).toBe(0.5);
    expect(parseSpokenQuantity("mukkal kilo")?.value).toBe(0.75);
  });

  it("parses the spec's Hindi fractions", () => {
    expect(parseSpokenQuantity("aadha kilo")?.value).toBe(0.5);
    expect(parseSpokenQuantity("pauna kilo")?.value).toBe(0.75);
    expect(parseSpokenQuantity("dedh kilo")?.value).toBe(1.5);
    expect(parseSpokenQuantity("dhai kilo")?.value).toBe(2.5);
    expect(parseSpokenQuantity("sawa kilo")?.value).toBe(1.25);
  });

  it("parses the spec's counting words", () => {
    expect(parseSpokenQuantity("rendu can")?.value).toBe(2);
    expect(parseSpokenQuantity("do patte")?.value).toBe(2);
    expect(parseSpokenQuantity("ek patta")?.value).toBe(1);
    expect(parseSpokenQuantity("paanch piece")?.value).toBe(5);
  });

  it("parses digits and written fractions", () => {
    expect(parseSpokenQuantity("2 kg")?.value).toBe(2);
    expect(parseSpokenQuantity("0.5 kilo")?.value).toBe(0.5);
    expect(parseSpokenQuantity("1/2 kilo")?.value).toBe(0.5);
  });

  it("handles number plus fraction compounds", () => {
    expect(parseSpokenQuantity("do aadha kilo")?.value).toBe(2.5);
  });

  it("returns undefined when there is no quantity", () => {
    expect(parseSpokenQuantity("mysore pak")).toBeUndefined();
    expect(parseSpokenQuantity("")).toBeUndefined();
  });
});

describe("detectSpokenUnit", () => {
  it("picks up the unit the customer said", () => {
    expect(detectSpokenUnit("kaal kilo mysore pak")).toBe("kg");
    expect(detectSpokenUnit("rendu can thanni")).toBe("can");
    expect(detectSpokenUnit("do patte dolo")).toBe("strip");
  });

  it("returns undefined when no unit was spoken", () => {
    expect(detectSpokenUnit("do dena")).toBeUndefined();
  });
});

describe("normalizeQuantity — weight items", () => {
  it("accepts quarter and half kilo", () => {
    const quarter = normalizeQuantity("kaal kilo", KG);
    expect(quarter).toMatchObject({ ok: true, quantity: 0.25 });

    const half = normalizeQuantity("arai kilo", KG);
    expect(half).toMatchObject({ ok: true, quantity: 0.5 });
  });

  it("rejects quantities below the smallest sellable step", () => {
    const r = normalizeQuantity(0.1, KG);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe("below_step");
  });

  it("rejects quantities that are not a multiple of the step", () => {
    // 0.3 kg when the shop sells in 250g steps
    const r = normalizeQuantity(0.3, { ...KG, quantityStep: 0.25 });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe("not_a_step_multiple");
  });

  it("accepts a valid multiple without float error", () => {
    const r = normalizeQuantity(0.75, KG);
    expect(r).toMatchObject({ ok: true, quantity: 0.75 });
  });

  it("flags quantities above the configured maximum", () => {
    const r = normalizeQuantity(50, KG);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe("exceeds_max");
  });
});

describe("normalizeQuantity — discrete items", () => {
  // The rule the spec calls out explicitly.
  it("refuses half a water can rather than rounding it", () => {
    const r = normalizeQuantity("aadha can", CAN);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.reason).toBe("fractional_discrete_unit");
      expect(r.message).toContain("whole");
    }
  });

  it("accepts whole cans", () => {
    expect(normalizeQuantity("rendu can", CAN)).toMatchObject({
      ok: true,
      quantity: 2,
    });
  });

  it("accepts whole medicine strips", () => {
    expect(normalizeQuantity("do patte", STRIP)).toMatchObject({
      ok: true,
      quantity: 2,
    });
  });

  it("flags an unusually large strip count for human review", () => {
    const r = normalizeQuantity(40, STRIP);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe("exceeds_max");
  });
});

describe("normalizeQuantity — bad input", () => {
  it("asks again when nothing numeric was heard", () => {
    const r = normalizeQuantity("umm bhaiya woh", KG);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe("not_understood");
  });

  it("rejects zero and negative quantities", () => {
    expect(normalizeQuantity(0, KG).ok).toBe(false);
    expect(normalizeQuantity(-2, CAN).ok).toBe(false);
  });
});
