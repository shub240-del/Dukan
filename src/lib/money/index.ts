/**
 * Money. Integer paise only.
 *
 * Spec §53: "Do not allow the model to submit authoritative prices or totals."
 * Every rupee figure the customer hears or the owner sees originates here.
 *
 * ROUNDING POLICY
 * ---------------
 * A line total is `quantity * unitPricePaise`. Because quantity can be
 * fractional for weight items (0.25 kg), the product can land on a fraction of
 * a paisa. We round HALF UP to the nearest paisa, deterministically, and we do
 * the multiplication in a milli-paise integer space first so that binary
 * floating point never decides a price.
 *
 * Worked example from the spec:
 *   Mysore Pak  64000 paise/kg * 0.25 kg = 16000 paise = Rs 160
 *   Kaju Katli  80000 paise/kg * 0.5  kg = 40000 paise = Rs 400
 *   Order total                            56000 paise = Rs 560
 */

/** Quantities are held to 3 decimal places (1 gram when the unit is kg). */
const QUANTITY_SCALE = 1000;

export class MoneyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MoneyError";
  }
}

function assertSafeInteger(value: number, label: string): void {
  if (!Number.isFinite(value) || !Number.isSafeInteger(value)) {
    throw new MoneyError(`${label} must be a safe integer, received ${value}`);
  }
}

/**
 * Convert a rupee figure (as written in a Google Sheet) to integer paise.
 * Accepts at most 2 decimal places; anything finer is a data error, not a
 * rounding opportunity.
 */
export function rupeesToPaise(rupees: number): number {
  if (!Number.isFinite(rupees)) {
    throw new MoneyError(`Price must be a finite number, received ${rupees}`);
  }
  if (rupees < 0) {
    throw new MoneyError(`Price cannot be negative, received ${rupees}`);
  }
  const paise = Math.round(rupees * 100);
  if (Math.abs(rupees * 100 - paise) > 1e-6) {
    throw new MoneyError(
      `Price ${rupees} has sub-paisa precision and cannot be represented exactly`,
    );
  }
  return paise;
}

/**
 * Multiply a unit price by a quantity and return integer paise.
 * Half-up rounding, computed through integers.
 */
export function lineTotalPaise(
  unitPricePaise: number,
  quantity: number,
): number {
  assertSafeInteger(unitPricePaise, "unitPricePaise");
  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw new MoneyError(`Quantity must be a positive number, got ${quantity}`);
  }

  // Scale the quantity into an integer so the multiply is integer * integer.
  const scaledQty = Math.round(quantity * QUANTITY_SCALE);
  if (Math.abs(quantity * QUANTITY_SCALE - scaledQty) > 1e-6) {
    throw new MoneyError(
      `Quantity ${quantity} is finer than 1/${QUANTITY_SCALE} of a unit`,
    );
  }

  const milliPaise = unitPricePaise * scaledQty; // paise * 1000
  // Half-up to the nearest whole paisa.
  const paise = Math.floor((milliPaise + QUANTITY_SCALE / 2) / QUANTITY_SCALE);
  assertSafeInteger(paise, "lineTotalPaise result");
  return paise;
}

/** Sum line totals. Separate function so there is exactly one summing path. */
export function sumPaise(values: number[]): number {
  let total = 0;
  for (const v of values) {
    assertSafeInteger(v, "paise value");
    total += v;
  }
  assertSafeInteger(total, "sum");
  return total;
}

/**
 * Format paise for display using the Indian numbering system.
 * 12450000 paise -> "Rs 1,24,500"
 */
export function formatPaise(
  paise: number,
  opts: { withSymbol?: boolean } = {},
): string {
  assertSafeInteger(paise, "paise");
  const { withSymbol = true } = opts;
  const rupees = paise / 100;
  const hasPaise = paise % 100 !== 0;
  const formatted = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: hasPaise ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(rupees);
  return withSymbol ? `₹${formatted}` : formatted;
}
