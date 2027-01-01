/**
 * The reasons a plan is listed without a position, with the sentence the site shows for each, and
 * the check that finds the reason.
 */
import type { FirmStatus, Plan, PlanField } from './records.ts';
import type { PlanNumbers } from './cost.ts';
import { DAY_MS, type Method } from './method.ts';

/** Why a plan is listed without a position. */
export type Unranked =
  | 'firm_status'
  | 'one_payout'
  | 'not_checked'
  | 'price_unknown'
  | 'fee_unknown'
  | 'max_loss_unknown'
  | 'target_unknown'
  | 'limit_unknown'
  | 'too_few_facts'
  | 'stale'
  | 'no_rate'
  | 'other_size';

/** What the site says about each reason. */
export const UNRANKED_TEXT: Record<Unranked, string> = {
  firm_status: 'This firm is not ranked right now.',
  one_payout: 'It pays out once and then ends, so it is not ranked with accounts you keep.',
  not_checked: 'We have not checked all of its prices and limits yet.',
  price_unknown: 'The firm does not publish a price for it.',
  fee_unknown: 'It has an activation fee, but the firm does not say how much.',
  max_loss_unknown: 'The firm does not publish the max loss.',
  target_unknown: 'The firm does not publish the profit target of its test.',
  limit_unknown: 'The firm does not say how the max loss moves.',
  too_few_facts: 'The firm publishes too few of the core facts.',
  stale: 'We have not been able to read its page lately.',
  no_rate: 'We have no exchange rate for its currency today.',
  other_size:
    'Its account is in another currency and is not worth about this many dollars, so it is not ranked with these accounts.',
};

/** The facts a place rests on. While we have not looked at one of them, the plan gets no place. */
const FACTS_BEHIND_A_PLACE: readonly PlanField[] = ['listPrice', 'activationFee', 'maxLoss'];

/** Everything the check looks at. */
interface PlanToCheck {
  plan: Plan;
  firmStatus: FirmStatus;
  /** What the plan costs, worked out by `calculatePlanNumbers`. */
  numbers: PlanNumbers;
  /** How many of its core facts are answered. */
  coreKnown: number;
  /** What one unit of the account's currency is worth in dollars. Undefined: we have no rate. */
  accountRate: number | undefined;
}

/**
 * The reason a plan gets no position, or null when it gets one. A plan can have several reasons:
 * the first one found is shown, so the order of the checks matters.
 */
export function findUnrankedReason(
  { plan, firmStatus, numbers, coreKnown, accountRate }: PlanToCheck,
  method: Method,
  now: string,
): Unranked | null {
  if (firmStatus === 'not_ranked' || firmStatus === 'closed') return 'firm_status';
  if (!method.onePayoutRanked && paysOutOnlyOnce(plan)) return 'one_payout';

  // Nothing is said about the firm while we have not looked ourselves.
  if (FACTS_BEHIND_A_PLACE.some((field) => plan.facts[field].state === 'not_checked')) {
    return 'not_checked';
  }

  if (numbers.priceToday === null) return 'price_unknown';
  if (numbers.maxLossUsd === null && plan.facts.maxLoss.state !== 'known') {
    return 'max_loss_unknown';
  }
  if (numbers.cost === null) return 'fee_unknown';
  // Both amounts are known here, so what is missing is the rate to turn them into dollars.
  if (numbers.costUsd === null || numbers.maxLossUsd === null) return 'no_rate';
  if (numbers.tries === null) return findMissingTestRule(plan);
  // Only a max loss of nothing leaves the order without a number to start from.
  if (numbers.base === null) return 'max_loss_unknown';

  if (method.sizeWithin !== null) {
    if (accountRate === undefined) return 'no_rate';
    if (isWorthAnotherNumber(accountRate, method.sizeWithin)) return 'other_size';
  }

  if (coreKnown < method.minCoreFacts) return 'too_few_facts';
  if (isStaleTooLong(plan, method, now)) return 'stale';
  return null;
}

/**
 * Why the tries of a plan's test cannot be worked out: which of the rules they rest on is missing.
 * Only asked under a method that counts the tries.
 */
function findMissingTestRule(plan: Plan): Unranked {
  const { profitTargets, drawdownType, maxLoss } = plan.facts;
  // Nothing is said about the firm while we have not looked ourselves.
  if (profitTargets.state === 'not_checked') return 'not_checked';
  if (profitTargets.state === 'not_published') return 'target_unknown';
  // A max loss of nothing cannot be divided by, however it moves.
  if (maxLoss.state === 'known' && !maxLoss.value) return 'max_loss_unknown';
  return drawdownType.state === 'not_checked' ? 'not_checked' : 'limit_unknown';
}

/**
 * A trial that pays one reward and ends, or a challenge for one fixed prize, is another kind of
 * product than an account a trader keeps. Its price says nothing about the cost of getting such an
 * account, so it gets no place among them. A reader says so by answering "does not apply" to the
 * days between payouts: there is no second payout.
 */
function paysOutOnlyOnce(plan: Plan): boolean {
  return plan.facts.payoutEvery.state === 'not_applicable';
}

/**
 * A group is named by a number, and that number means dollars. An account in another currency
 * stands with the dollar accounts of the same number only while it is worth about as much. This
 * says when it is not: when one unit of its currency is more than `sizeWithin` percent away from
 * one dollar.
 */
function isWorthAnotherNumber(accountRate: number, sizeWithin: number): boolean {
  return Math.abs(accountRate - 1) * 100 > sizeWithin;
}

/** Whether we have been unable to read the plan for longer than the method allows. */
function isStaleTooLong(plan: Plan, method: Method, now: string): boolean {
  if (!plan.staleSince) return false;
  return Date.parse(now) - Date.parse(plan.staleSince) > method.staleDays * DAY_MS;
}
