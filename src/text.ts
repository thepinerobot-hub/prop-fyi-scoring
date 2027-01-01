/** Two small helpers for texts: an order that is the same on every computer, and a size in short. */

/**
 * Compares two texts for a sort: below zero when `a` comes first, 0 when they are the same. It goes
 * by the plain value of the characters and not by the rules of a language, so the order is the same
 * on every computer.
 */
export function compareText(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

/** 50000 -> "50k", the form used in the name of a group. */
export function sizeSlug(units: number): string {
  return units % 1000 === 0 ? `${units / 1000}k` : String(units);
}
