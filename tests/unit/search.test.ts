import { describe, it, expect } from "vitest";
import { searchMenu, normalizeText, findAliasCollisions } from "@/lib/search";
import { SWEETS_CATALOGUE, WATER_CATALOGUE } from "@/data/demo-catalogue";

describe("normalizeText", () => {
  it("folds case, punctuation and diacritics", () => {
    expect(normalizeText("Mysore  Pak!")).toBe("mysore pak");
    expect(normalizeText("KAJU-KATLI")).toBe("kaju katli");
  });
});

describe("searchMenu — direct matches", () => {
  it("finds an item by exact name", () => {
    const r = searchMenu(SWEETS_CATALOGUE, "Mysore Pak");
    expect(r.results[0].item.itemId).toBe("SWEET-001");
    expect(r.results[0].reason).toBe("exact_name");
    expect(r.ambiguous).toBe(false);
  });

  it("finds an item by romanised alias", () => {
    const r = searchMenu(SWEETS_CATALOGUE, "maisur pak");
    expect(r.results[0].item.itemId).toBe("SWEET-001");
  });

  it("finds an item by Tamil script alias", () => {
    const r = searchMenu(SWEETS_CATALOGUE, "மைசூர் பாக்");
    expect(r.results[0].item.itemId).toBe("SWEET-001");
  });

  it("finds an item by Devanagari alias", () => {
    const r = searchMenu(SWEETS_CATALOGUE, "काजू कतली");
    expect(r.results[0].item.itemId).toBe("SWEET-002");
  });

  it("maps a colloquial phrase to the water can", () => {
    const r = searchMenu(WATER_CATALOGUE, "thanni can");
    expect(r.results[0].item.itemId).toBe("WATER-001");
  });

  it("tolerates transcription wobble", () => {
    const r = searchMenu(SWEETS_CATALOGUE, "jilebi");
    expect(r.results[0].item.itemId).toBe("SWEET-007");
  });
});

describe("searchMenu — ambiguity", () => {
  // The behaviour the spec calls out: do not auto-select.
  it("returns both kaju items and marks the query ambiguous", () => {
    const r = searchMenu(SWEETS_CATALOGUE, "kaju");
    const ids = r.results.map((x) => x.item.itemId);
    expect(ids).toContain("SWEET-002");
    expect(ids).toContain("SWEET-003");
    expect(r.ambiguous).toBe(true);
  });

  it("is not ambiguous once the customer is specific", () => {
    const r = searchMenu(SWEETS_CATALOGUE, "Kaju Katli");
    expect(r.ambiguous).toBe(false);
    expect(r.results[0].item.itemId).toBe("SWEET-002");
  });
});

describe("searchMenu — availability honesty", () => {
  it("returns the out-of-stock item rather than hiding it", () => {
    const r = searchMenu(SWEETS_CATALOGUE, "rasmalai");
    expect(r.results.length).toBeGreaterThan(0);
    expect(r.results[0].item.itemId).toBe("SWEET-010");
    expect(r.results[0].item.inStock).toBe(false);
  });
});

describe("searchMenu — misses", () => {
  it("returns nothing for an item the shop does not sell", () => {
    const r = searchMenu(SWEETS_CATALOGUE, "pizza");
    expect(r.results).toHaveLength(0);
  });

  it("returns nothing for an empty query", () => {
    expect(searchMenu(SWEETS_CATALOGUE, "   ").results).toHaveLength(0);
  });

  it("ignores filler words around the product name", () => {
    const r = searchMenu(SWEETS_CATALOGUE, "mujhe aadha kilo jalebi chahiye");
    expect(r.results[0].item.itemId).toBe("SWEET-007");
  });
});

describe("findAliasCollisions", () => {
  it("reports no collisions in the seeded sweets catalogue", () => {
    expect(findAliasCollisions(SWEETS_CATALOGUE).size).toBe(0);
  });

  it("detects an alias claimed by two items", () => {
    const collisions = findAliasCollisions([
      { ...SWEETS_CATALOGUE[1], aliases: ["kaju"] },
      { ...SWEETS_CATALOGUE[2], aliases: ["kaju"] },
    ]);
    expect(collisions.get("kaju")).toEqual(["SWEET-002", "SWEET-003"]);
  });
});
