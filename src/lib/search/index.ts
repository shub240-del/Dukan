/**
 * Deterministic catalogue search (spec §51).
 *
 * The voice agent may ONLY offer products this function returns. It is
 * deliberately boring: normalise, match aliases, controlled fuzzy fallback.
 * No embeddings, no model call, no invention.
 *
 * The important behaviour is the refusal: when "kaju" matches both Kaju Katli
 * and Kaju Roll, we return BOTH and let the agent ask. Picking the more
 * popular one would be a wrong order shipped to a real house.
 */

import type { MenuItem } from "@/types";

export type MatchReason =
  | "exact_name"
  | "exact_alias"
  | "name_prefix"
  | "name_contains"
  | "alias_contains"
  | "fuzzy";

export interface SearchResult {
  item: MenuItem;
  reason: MatchReason;
  /** 0..1, higher is better. Used only for ordering, never for auto-select. */
  score: number;
}

export interface SearchResponse {
  query: string;
  results: SearchResult[];
  /** True when several items are plausible and the agent must ask. */
  ambiguous: boolean;
}

/** Fold case, strip punctuation, collapse whitespace, drop diacritics. */
export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Words that carry no product meaning on an Indian order call. */
const STOP_WORDS = new Set([
  "a", "an", "the", "me", "mujhe", "naaku", "enakku",
  "venum", "chahiye", "kavali", "do", "dena", "de", "bhej", "bhejo",
  "please", "ok", "hai", "hain", "irukka", "undaa", "kitna", "kitne",
  "ka", "ki", "ke", "kg", "kilo", "piece", "pieces", "can", "cans",
  "packet", "pack", "strip", "patta", "patte", "bottle",
  // Quantity words. "arai kilo kaju katli" is a request for Kaju Katli; the
  // quantity is parsed separately by lib/quantities and must not influence
  // which product is matched.
  "kaal", "kal", "arai", "aarai", "mukkal", "aadha", "adha", "aadhaa",
  "pav", "paav", "pauna", "paune", "sawa", "dedh", "derh", "dhai", "dhaai",
  "adhai", "half", "quarter", "oru", "onnu", "rendu", "ek", "teen", "char",
  "chaar", "paanch", "panch",
]);

function contentTokens(text: string): string[] {
  return normalizeText(text)
    .split(" ")
    .filter((t) => t.length > 1 && !STOP_WORDS.has(t) && !/^\d+$/.test(t));
}

/** Levenshtein distance, capped for performance on short product names. */
function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  let curr = new Array<number>(b.length + 1);

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    [prev, curr] = [curr, prev];
  }
  return prev[b.length];
}

/** Similarity in 0..1 derived from edit distance. */
function similarity(a: string, b: string): number {
  const longest = Math.max(a.length, b.length);
  if (longest === 0) return 1;
  return 1 - editDistance(a, b) / longest;
}

/** Anything at or above this counts as a plausible fuzzy match. */
const FUZZY_THRESHOLD = 0.78;

/** Results within this score of the best are treated as equally plausible. */
const AMBIGUITY_BAND = 0.08;

export interface SearchOptions {
  /** Include items flagged inactive. Default false. */
  includeInactive?: boolean;
  /** Maximum results returned. Default 5. */
  limit?: number;
}

/**
 * Search a shop's catalogue.
 *
 * Out-of-stock items ARE returned, with inStock=false intact. Spec §51:
 * "Never hide the fact that it is unavailable." Hiding it would make the
 * agent say "we don't have that" when the real answer is "we have it, it's
 * finished today" — a different sentence with a different consequence.
 */
export function searchMenu(
  catalogue: MenuItem[],
  query: string,
  options: SearchOptions = {},
): SearchResponse {
  const { includeInactive = false, limit = 5 } = options;
  const normalizedQuery = normalizeText(query);

  if (!normalizedQuery) {
    return { query, results: [], ambiguous: false };
  }

  const queryTokens = contentTokens(query);
  const pool = catalogue.filter((i) => includeInactive || i.active);
  const matches: SearchResult[] = [];

  for (const item of pool) {
    const name = normalizeText(item.name);
    const aliases = item.aliases.map(normalizeText);

    let best: { reason: MatchReason; score: number } | undefined;

    const consider = (reason: MatchReason, score: number) => {
      if (!best || score > best.score) best = { reason, score };
    };

    if (name === normalizedQuery) consider("exact_name", 1);
    if (aliases.includes(normalizedQuery)) consider("exact_alias", 0.98);
    if (name.startsWith(normalizedQuery)) consider("name_prefix", 0.92);
    if (name.includes(normalizedQuery)) consider("name_contains", 0.88);
    if (aliases.some((a) => a.includes(normalizedQuery))) {
      consider("alias_contains", 0.86);
    }

    // Token overlap, scored on BOTH precision and recall.
    //
    // Precision alone ("how many of the caller's words did we match?") makes
    // "kaju katli" score almost the same against Kaju Katli and Kaju Roll,
    // because both contain "kaju" — so a fully specified name looks as
    // ambiguous as the bare word, and the agent asks a question it does not
    // need to ask.
    //
    // Recall ("how much of THIS item's name did the caller say?") separates
    // them: "kaju katli" covers all of Kaju Katli and half of Kaju Roll.
    if (queryTokens.length > 0) {
      const nameTokens = contentTokens(item.name);
      const aliasTokens = aliases.flatMap(contentTokens);
      const haystack = new Set([...nameTokens, ...aliasTokens]);
      const hits = queryTokens.filter((t) => haystack.has(t)).length;
      if (hits > 0) {
        const precision = hits / queryTokens.length;
        const querySet = new Set(queryTokens);
        const nameCovered =
          nameTokens.length > 0
            ? nameTokens.filter((t) => querySet.has(t)).length /
              nameTokens.length
            : 0;
        consider("name_contains", 0.8 + 0.15 * precision * nameCovered);
      }
    }

    // Controlled fuzzy fallback for transcription wobble: maisur / mysore.
    if (!best) {
      const candidates = [name, ...aliases];
      let bestSim = 0;
      for (const c of candidates) {
        bestSim = Math.max(bestSim, similarity(normalizedQuery, c));
        for (const qt of queryTokens) {
          for (const ct of contentTokens(c)) {
            bestSim = Math.max(bestSim, similarity(qt, ct));
          }
        }
      }
      if (bestSim >= FUZZY_THRESHOLD) {
        consider("fuzzy", bestSim * 0.8);
      }
    }

    if (best) matches.push({ item, reason: best.reason, score: best.score });
  }

  matches.sort(
    (a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name),
  );

  const results = matches.slice(0, limit);

  // Ambiguous when two or more results are close enough that choosing between
  // them would be a guess. An exact name match beats everything, so a precise
  // query is never ambiguous.
  let ambiguous = false;
  if (results.length > 1 && results[0].reason !== "exact_name") {
    ambiguous = results[0].score - results[1].score <= AMBIGUITY_BAND;
  }

  return { query, results, ambiguous };
}

/**
 * Detect alias collisions across a catalogue (spec §58).
 * Returns a map of alias -> itemIds, for aliases claimed by more than one item.
 * Used to reject bad generated aliases before they reach the database.
 */
export function findAliasCollisions(
  catalogue: MenuItem[],
): Map<string, string[]> {
  const owners = new Map<string, string[]>();
  for (const item of catalogue) {
    for (const alias of item.aliases) {
      const key = normalizeText(alias);
      if (!key) continue;
      const list = owners.get(key) ?? [];
      if (!list.includes(item.itemId)) list.push(item.itemId);
      owners.set(key, list);
    }
  }
  return new Map([...owners].filter(([, ids]) => ids.length > 1));
}
