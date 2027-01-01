/**
 * The tries: how often a test is bought until it is passed, on even odds.
 *
 * A test is a bet. It is won when the account reaches the profit target, and lost when it reaches
 * the max loss first. How often it is won depends on who trades, and nobody outside the firms knows
 * that. So the sum takes the one case that needs no number about the trader: even odds, where a
 * trade is as likely to win a dollar as to lose one. The answer then follows from the rules alone,
 * and no way of sizing trades makes it better without an edge.
 *
 *   The max loss never moves:      the test is won max loss ÷ (max loss + target) of the time.
 *                                  A target as large as the max loss: one time in two.
 *   The max loss trails live:      the room does not grow while the account wins, so the same bet
 *                                  is won less often: one time in 2.72 for the same target.
 *   It trails once a day:          between the two.
 *
 * The tries are one divided by that share, one phase after the other. They are arithmetic, not a
 * forecast: firms that publish figures say that most traders pass less often than this.
 */
import type { Fact, Plan, PlanValues } from './records.ts';
import { knownValue } from './facts.ts';
import type { TriesSettings } from './method.ts';

/** How a max loss moves, as far as the tries go. */
type LimitKind = 'fixed' | 'end_of_day' | 'live';

/**
 * The kind of each way a max loss can move. One that moves up a single time counts as fixed: in the
 * test it nearly always stays where it started.
 */
const KIND_OF_LIMIT: Readonly<Record<PlanValues['drawdownType'], LimitKind>> = {
  static: 'fixed',
  once: 'fixed',
  end_of_day: 'end_of_day',
  intraday: 'live',
};

/**
 * How often the test of a plan is bought until it is passed, on even odds, to two decimals. 1 for a
 * plan without a test. Null when the firm does not say what the sum needs: the targets, the max
 * loss, or how the max loss moves.
 */
export function calculateTries(plan: Plan, settings: TriesSettings): number | null {
  const targets = targetsOf(plan.facts.profitTargets);
  if (targets === null) return null;
  // No target, no test: an instant account is funded at the first try.
  if (targets.length === 0) return 1;

  const maxLoss = knownValue(plan.facts, 'maxLoss');
  const kind = kindOfLimit(plan);
  if (!maxLoss || kind === null) return null;

  let tries = 1;
  for (const target of targets) {
    // The target is a percent of the account's size, and the max loss is in cents: both as cents.
    const targetCents = target * plan.size;
    tries *= triesForPhase(targetCents / maxLoss, kind, settings);
  }
  return Math.round(tries * 100) / 100;
}

/**
 * The profit targets of a plan, one for each phase, in percent. Empty when the plan has no test.
 * Null when nobody can tell: the firm does not publish them, or we have not looked.
 */
function targetsOf(fact: Fact<number[]>): readonly number[] | null {
  if (fact.state === 'known') return fact.value ?? [];
  if (fact.state === 'none' || fact.state === 'not_applicable') return [];
  return null;
}

/** How the max loss of a plan moves, or null when that is not known. */
function kindOfLimit(plan: Plan): LimitKind | null {
  const drawdownType = knownValue(plan.facts, 'drawdownType');
  if (drawdownType === undefined) return null;
  // A record can hold a way the list does not know yet. Nobody can work out its tries.
  const kind: LimitKind | undefined = KIND_OF_LIMIT[drawdownType];
  return kind ?? null;
}

/**
 * The tries one phase takes. `ratio`: the target divided by the max loss, so 1.5 is a target one
 * and a half times the max loss.
 */
function triesForPhase(ratio: number, kind: LimitKind, settings: TriesSettings): number {
  if (kind === 'fixed') return triesWithFixedLimit(ratio);
  if (kind === 'live') return triesWithLiveLimit(ratio);
  // A limit that moves once a day stands between the two: the method says where.
  const fixed = triesWithFixedLimit(ratio);
  return fixed + settings.endOfDay * (triesWithLiveLimit(ratio) - fixed);
}

/**
 * A max loss that never moves. On even odds the account reaches the target before the max loss in
 * max loss ÷ (max loss + target) of all tries, so it takes 1 + target ÷ max loss of them.
 */
function triesWithFixedLimit(ratio: number): number {
  return 1 + ratio;
}

/**
 * A max loss that follows the highest balance, and stops at the starting balance as nearly all of
 * them do. While the target is the smaller one, the limit trails all the way: e to the power of
 * target ÷ max loss. A larger target is reached in two legs. First a profit as large as the max
 * loss, which moves the limit to the starting balance: e tries. Then the rest with a limit that no
 * longer moves: target ÷ max loss tries.
 */
function triesWithLiveLimit(ratio: number): number {
  return ratio <= 1 ? Math.exp(ratio) : Math.E * ratio;
}
