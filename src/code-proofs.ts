/**
 * What the firms' own checkouts showed for a discount code, and how long that holds.
 *
 * We put a code in at a checkout and look at the total. Either the price went down (a proof) or the
 * full price stayed (no effect). Both are kept per plan with the time of the test. A test speaks
 * for a plan only for a while: see `isTestStillGood`.
 *
 * `listSince` is the time the plan's list price last changed, and null when it never did or when
 * that does not matter to the question.
 */
import type { Code, Proof } from './records.ts';
import { isLive } from './codes.ts';
import { DAY_MS, type Method } from './method.ts';

/**
 * What a checkout showed for this plan with this code, while that still holds: the test is not
 * older than the method allows, and the list price has not moved since. Null when there is no such
 * test.
 */
export function findProof(
  code: Code,
  planId: string,
  method: Method,
  now: string,
  listSince: string | null = null,
): Proof | null {
  const proof = code.proofs?.[planId];
  if (!proof || !isTestStillGood(code, proof.at, method, now, listSince)) return null;
  return proof;
}

/**
 * When this plan's checkout showed the full price with the code in it, while that still holds. Null
 * when there is no such test.
 */
export function noEffectOn(
  code: Code,
  planId: string,
  method: Method,
  now: string,
  listSince: string | null = null,
): string | null {
  const testedAt = code.noEffect?.[planId];
  if (!testedAt || !isTestStillGood(code, testedAt, method, now, listSince)) return null;
  return testedAt;
}

/**
 * Whether a code counts in a ranking somewhere: a checkout has shown it on at least one plan,
 * lately. What a firm only advertises never counts, and neither does a code that pays the site.
 */
export function isCounted(code: Code, method: Method, now: string): boolean {
  return !code.paysTheSite && provenPlanIds(code, method, now).length > 0;
}

/** The ids of the plans a checkout has shown this code on, lately. */
export function provenPlanIds(code: Code, method: Method, now: string): string[] {
  const testedPlanIds = Object.keys(code.proofs ?? {});
  return testedPlanIds.filter((planId) => findProof(code, planId, method, now) !== null);
}

/**
 * A test speaks for a plan as long as the code is on offer, the test is young enough and the list
 * price has not moved since.
 */
function isTestStillGood(
  code: Code,
  testedAt: string,
  method: Method,
  now: string,
  listSince: string | null,
): boolean {
  if (!isLive(code, now)) return false;
  const isYoungEnough = Date.parse(now) - Date.parse(testedAt) <= method.proofDays * DAY_MS;
  const hasPriceMovedSince = listSince !== null && testedAt < listSince;
  return isYoungEnough && !hasPriceMovedSince;
}
