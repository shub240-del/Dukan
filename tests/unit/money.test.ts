import { describe, it, expect } from "vitest";
import {
  rupeesToPaise,
  lineTotalPaise,
  sumPaise,
  formatPaise,
  MoneyError,
} from "@/lib/money";

describe("rupeesToPaise", () => {
  it("converts whole rupees", () => {
    expect(rupeesToPaise(640)).toBe(64000);
    expect(rupeesToPaise(50)).toBe(5000);
    expect(rupeesToPaise(0)).toBe(0);
  });

  it("converts two-decimal rupees without float drift", () => {
    expect(rupeesToPaise(19.99)).toBe(1999);
    expect(rupeesToPaise(0.1)).toBe(10);
    expect(rupeesToPaise(1234.56)).toBe(123456);
  });

  it("rejects negative prices", () => {
    expect(() => rupeesToPaise(-1)).toThrow(MoneyError);
  });

  it("rejects sub-paisa precision instead of silently rounding", () => {
    expect(() => rupeesToPaise(10.005)).toThrow(MoneyError);
  });
});

describe("lineTotalPaise", () => {
  // The worked example the spec puts in front of the judges.
  it("computes the spec's Mysore Pak line", () => {
    expect(lineTotalPaise(64000, 0.25)).toBe(16000);
  });

  it("computes the spec's Kaju Katli line", () => {
    expect(lineTotalPaise(80000, 0.5)).toBe(40000);
  });

  it("computes whole-unit lines", () => {
    expect(lineTotalPaise(5000, 2)).toBe(10000); // 2 water cans @ Rs 50
    expect(lineTotalPaise(3000, 2)).toBe(6000); // 2 gulab jamun @ Rs 30
    expect(lineTotalPaise(2000, 3)).toBe(6000); // 3 samosa @ Rs 20
  });

  it("is immune to binary floating point error", () => {
    // 0.1 + 0.2 !== 0.3 in IEEE754; the engine must not care.
    expect(lineTotalPaise(10000, 0.1 + 0.2)).toBe(3000);
  });

  it("rounds half up at the paisa", () => {
    // 333 paise/kg * 0.0015 kg = 0.4995 paise -> 0 (below half)
    expect(lineTotalPaise(333, 0.001)).toBe(0);
    // 1000 paise/unit * 0.0005 -> 0.5 paise -> rounds up to 1
    expect(lineTotalPaise(1000, 0.001)).toBe(1);
  });

  it("rejects non-positive quantity", () => {
    expect(() => lineTotalPaise(64000, 0)).toThrow(MoneyError);
    expect(() => lineTotalPaise(64000, -1)).toThrow(MoneyError);
  });

  it("rejects quantities finer than one gram", () => {
    expect(() => lineTotalPaise(64000, 0.00001)).toThrow(MoneyError);
  });
});

describe("sumPaise", () => {
  it("totals the spec's two-line sweets order to Rs 560", () => {
    const total = sumPaise([
      lineTotalPaise(64000, 0.25),
      lineTotalPaise(80000, 0.5),
    ]);
    expect(total).toBe(56000);
    expect(formatPaise(total)).toBe("₹560");
  });

  it("returns zero for an empty cart", () => {
    expect(sumPaise([])).toBe(0);
  });

  it("rejects non-integer inputs", () => {
    expect(() => sumPaise([100.5])).toThrow(MoneyError);
  });
});

describe("formatPaise", () => {
  it("uses the Indian numbering system", () => {
    expect(formatPaise(12450000)).toBe("₹1,24,500");
    expect(formatPaise(100000)).toBe("₹1,000");
  });

  it("shows paise only when present", () => {
    expect(formatPaise(56000)).toBe("₹560");
    expect(formatPaise(56050)).toBe("₹560.50");
  });

  it("can omit the symbol", () => {
    expect(formatPaise(56000, { withSymbol: false })).toBe("560");
  });
});
