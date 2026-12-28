/**
 * Money is stored as integer cents to avoid floating-point rounding errors.
 */

const AMOUNT_PATTERN = /^\d+(\.\d{1,2})?$/;
const MAX_CENTS = 1_000_000_000_00; // one billion

/**
 * Parses user input such as "12", "12.5", "$1,234.56" into cents.
 * Returns null for anything that isn't a positive amount with at most 2 decimals.
 */
export function parseAmount(input: string): number | null {
  const cleaned = input.trim().replace(/^\$/, "").replace(/,/g, "");
  if (!AMOUNT_PATTERN.test(cleaned)) return null;

  const [whole, fraction = ""] = cleaned.split(".");
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (cents <= 0 || cents > MAX_CENTS) return null;
  return cents;
}

/** Cents → "12.50", suitable for an <input> value. */
export function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2);
}

const formatters = new Map<string, Intl.NumberFormat>();

export function formatMoney(cents: number, currency = "USD"): string {
  let formatter = formatters.get(currency);
  if (!formatter) {
    formatter = new Intl.NumberFormat("en-US", { style: "currency", currency });
    formatters.set(currency, formatter);
  }
  return formatter.format(cents / 100);
}
