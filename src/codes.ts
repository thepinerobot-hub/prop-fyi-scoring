/**
 * A discount code as it is advertised: which plans it is for, whether it is still on offer, and
 * what it says it takes off.
 *
 * This is only what is said. What a checkout really showed is in `code-proofs.ts`, and only that
 * can lower the price a plan is ranked on.
 */
import type { Code, PlanIdentity } from './records.ts';

/**
 * Whether a code is for this plan. A code names plan lines, account sizes or plan types, and every
 * kind it names has to fit. A code that names nothing, and is not marked as "for all", fits no
 * plan.
 */
export function isCodeForPlan(
  code: Code,
  plan: Pick<PlanIdentity, 'firm' | 'slug' | 'size' | 'type'>,
): boolean {
  if (code.firm !== plan.firm) return false;
  const { all, planSlugs, sizes, types } = code.appliesTo;
  if (all) return true;

  const namesNothing = planSlugs.length === 0 && sizes.length === 0 && types.length === 0;
  if (namesNothing) return false;

  // A line is named as a whole ("access"), or by one of its sizes ("access@25000").
  const namesThisLine =
    planSlugs.includes(plan.slug) || planSlugs.includes(`${plan.slug}@${plan.size}`);
  if (planSlugs.length > 0 && !namesThisLine) return false;
  if (sizes.length > 0 && !sizes.includes(plan.size)) return false;
  if (types.length > 0 && !types.includes(plan.type)) return false;
  return true;
}

/** Still on offer, whether or not a checkout has shown it. */
export function isLive(code: Code, now: string): boolean {
  const isOffered = code.status === 'works' || code.status === 'untested';
  const isBeforeItsEnd = code.endsAt === null || code.endsAt > now;
  return isOffered && isBeforeItsEnd;
}

/**
 * The share the firm advertises for this plan, in percent. Some codes take another share off some
 * plan lines ("access"), or off one size of a line ("access@25000"): the size counts before the
 * line. Null: the code takes off an amount. Without a plan it is the code's general share.
 */
export function findAdvertisedShare(
  code: Pick<Code, 'percentOff' | 'percentBySlug'>,
  plan?: Pick<PlanIdentity, 'slug' | 'size'>,
): number | null {
  if (!plan) return code.percentOff;
  const shareOfSize = code.percentBySlug?.[`${plan.slug}@${plan.size}`];
  const shareOfLine = code.percentBySlug?.[plan.slug];
  return shareOfSize ?? shareOfLine ?? code.percentOff;
}

/**
 * What the advertised amount would make of a price, in cents. Said by the firm, not shown by a
 * checkout. A price never goes below zero.
 */
export function priceWith(
  code: Pick<Code, 'percentOff' | 'centsOff' | 'percentBySlug'>,
  listCents: number,
  plan?: Pick<PlanIdentity, 'slug' | 'size'>,
): number {
  const share = findAdvertisedShare(code, plan);
  if (share !== null) return Math.round((listCents * (100 - share)) / 100);
  return Math.max(0, listCents - (code.centsOff ?? 0));
}
