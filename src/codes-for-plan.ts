/**
 * The discount codes of one plan, in two kinds that never mix: the one code that lowers its ranked
 * price, because a checkout showed it, and the codes that are only advertised for it.
 */
import type { Code, PlanIdentity } from './records.ts';
import { noEffectOn, findProof } from './code-proofs.ts';
import { isCodeForPlan, isLive, priceWith } from './codes.ts';
import type { Method } from './method.ts';

/** What has to be known about a plan to find its codes. */
type PlanKey = Pick<PlanIdentity, 'id' | 'firm' | 'slug' | 'size' | 'type'>;

/** A code with the price of one plan when it is used, in cents. */
export interface CodePrice {
  code: Code;
  price: number;
}

/**
 * The proven code that leaves the lowest price on this plan, or null when no proven code makes it
 * cheaper. Equal prices: the code seen longest, then by name.
 *
 * A code that pays the site is passed over, so no deal with a firm can move one of its plans.
 *
 * `listSince`: when the list price last changed. A test from before then no longer holds.
 * `isBuyingAgain`: the buyer has bought from the firm before, so a code for new customers is passed
 * over too.
 */
export function findBestCode(
  codes: readonly Code[],
  plan: PlanKey,
  listCents: number,
  method: Method,
  now: string,
  listSince: string | null = null,
  isBuyingAgain = false,
): CodePrice | null {
  let best: CodePrice | null = null;
  for (const code of codes) {
    if (code.paysTheSite || !isCodeForPlan(code, plan)) continue;
    if (isBuyingAgain && code.newCustomersOnly) continue;
    const proof = findProof(code, plan.id, method, now, listSince);
    if (!proof || proof.after >= listCents) continue;
    const candidate: CodePrice = { code, price: proof.after };
    if (!best || isBetterCode(candidate, best)) best = candidate;
  }
  return best;
}

/**
 * Whether a code goes before the best one so far: a lower price, then seen earlier, then by name.
 */
function isBetterCode(candidate: CodePrice, best: CodePrice): boolean {
  if (candidate.price !== best.price) return candidate.price < best.price;
  if (candidate.code.firstSeenAt !== best.code.firstSeenAt) {
    return candidate.code.firstSeenAt < best.code.firstSeenAt;
  }
  return candidate.code.code < best.code.code;
}

/**
 * Codes on offer for this plan that no checkout has tried on it: what is said, with the price that
 * would follow. The lowest price first. Never counted.
 */
export function findAdvertisedCodes(
  codes: readonly Code[],
  plan: PlanKey,
  listCents: number,
  method: Method,
  now: string,
  listSince: string | null = null,
): CodePrice[] {
  const offers: CodePrice[] = [];
  for (const code of codes) {
    if (!isCodeForPlan(code, plan) || !isLive(code, now)) continue;
    // Once a checkout has answered, either way, its answer stands and not the advertisement.
    if (findProof(code, plan.id, method, now, listSince)) continue;
    if (noEffectOn(code, plan.id, method, now, listSince)) continue;
    const price = priceWith(code, listCents, plan);
    if (price < listCents) offers.push({ code, price });
  }
  return offers.sort((a, b) => a.price - b.price || (a.code.code < b.code.code ? -1 : 1));
}
