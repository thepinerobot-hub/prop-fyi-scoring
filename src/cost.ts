/**
 * What a plan costs. Two sums, one after the other:
 *
 *   1. The cost: what do you pay to get funded if you pass first time? The price of today, plus
 *      the months that count, plus the activation fee, minus money that comes back in cash on
 *      passing. It is what the site shows as a plan's cost.
 *   2. What the order starts from (since version 3): the fees until you are funded on even odds,
 *      with the test counted once for every try (`tries.ts`), for each $1,000 of max loss. A code
 *      for new customers lowers the first try only.
 *
 * All amounts are whole cents. The parts of the sums are kept with them, so anyone can redo them.
 */
import type { Code, Plan } from './records.ts';
import { findBestCode } from './codes-for-plan.ts';
import { chargedAmount, knownValue } from './facts.ts';
import type { Method } from './method.ts';
import { calculateTries } from './tries.ts';

/** US dollars for one unit of each currency, from the European Central Bank's daily rates. */
export type Rates = Readonly<Record<string, number>>;

/** The rates that never change: a dollar, and the two coins that stand for a dollar. */
export const DOLLARS: Rates = { USD: 1, USDC: 1, USDT: 1 };

/** One part of the cost. What lowers the cost, a code or a refund, has cents below zero. */
export interface CostPart {
  label: 'list' | 'code' | 'months' | 'activation' | 'refund';
  cents: number;
}

/** The numbers of one plan. Null means that nobody can tell. */
export interface PlanNumbers {
  /**
   * The lowest price a checkout has shown with a code, or the list price. In the fees' currency.
   */
  priceToday: number | null;
  /** The code that makes the price of today. Null when no code counts. */
  codeId: string | null;
  /**
   * What the plan costs at every further try, in the fees' currency: the price of today, unless
   * the code that makes it only works for a first purchase. Then it is the lowest price without
   * such a code.
   */
  priceAgain: number | null;
  /** What it costs to get funded if you pass first time, in the currency of the fees. */
  cost: number | null;
  /** The cost in US dollars, used for sorting. Equal to `cost` for dollar plans. */
  costUsd: number | null;
  /** True when `costUsd` was worked out with an exchange rate. */
  converted: boolean;
  /** Dollars of cost for every $1,000 you may lose. In cents, like every amount. */
  per1k: number | null;
  /** The most you may lose, in US dollars. */
  maxLossUsd: number | null;
  /** The parts of the cost, in order, so anyone can redo the sum. */
  parts: CostPart[];
  /**
   * How often the test is bought until it is passed, on even odds, to two decimals. 1 for a plan
   * without a test, and under a method that counts every test once. Null: the firm does not say
   * what the sum needs.
   */
  tries: number | null;
  /**
   * The fees until you are funded, in the currency of the fees: the test once for every try, plus
   * the fee after passing, minus the cash that comes back for the try that passes. With one try it
   * is the cost.
   */
  untilFunded: number | null;
  /** The same in US dollars. Equal to `untilFunded` for dollar plans. */
  untilFundedUsd: number | null;
  /**
   * What the order starts from, in US dollar cents, before the margins for the firm: the fees until
   * funded for each $1,000 of max loss, or the fees themselves under a method that does not count
   * the room.
   */
  base: number | null;
}

/** $1,000 in cents. */
const THOUSAND_DOLLARS = 100_000;

/**
 * Works out the numbers of one plan. `codes` are the codes of its firm, or of all firms: the ones
 * that are not for this plan are passed over.
 */
export function calculatePlanNumbers(
  plan: Plan,
  codes: readonly Code[],
  method: Method,
  rates: Rates,
  now: string,
): PlanNumbers {
  // Fees can be charged in another currency than the account is in.
  const feeRate = rates[plan.feeCurrency ?? plan.currency];
  const accountRate = rates[plan.currency];

  const maxLoss = knownValue(plan.facts, 'maxLoss');
  const maxLossUsd = maxLoss === undefined ? null : toDollars(maxLoss, accountRate);

  const numbers: PlanNumbers = {
    priceToday: null,
    codeId: null,
    priceAgain: null,
    cost: null,
    costUsd: null,
    converted: false,
    per1k: null,
    maxLossUsd,
    parts: [],
    tries: null,
    untilFunded: null,
    untilFundedUsd: null,
    base: null,
  };
  const listPrice = knownValue(plan.facts, 'listPrice');
  if (listPrice === undefined) return numbers;

  const listSince = plan.facts.listPrice.lastChangedAt;
  const best = findBestCode(codes, plan, listPrice, method, now, listSince);
  const priceToday = best ? best.price : listPrice;
  const months = countedMonths(plan, method);

  numbers.priceToday = priceToday;
  numbers.codeId = best ? best.code.id : null;
  numbers.priceAgain = priceToday;
  if (best?.code.newCustomersOnly) {
    // Whoever buys a second time is no new customer: the best code that still works, or none.
    const bestAgain = findBestCode(codes, plan, listPrice, method, now, listSince, true);
    numbers.priceAgain = bestAgain ? bestAgain.price : listPrice;
  }
  numbers.converted = feeRate !== undefined && feeRate !== 1;
  numbers.parts.push({ label: 'list', cents: listPrice });
  if (best) numbers.parts.push({ label: 'code', cents: best.price - listPrice });
  if (months > 1) numbers.parts.push({ label: 'months', cents: priceToday * (months - 1) });

  // An unknown fee makes the total unknown: a plan must not look cheap because a fee is hidden.
  const activation = chargedAmount(plan.facts.activationFee);
  if (activation === undefined) return numbers;
  if (activation > 0) numbers.parts.push({ label: 'activation', cents: activation });

  const paidForTest = priceToday * months;
  const refund = isRefundCounted(plan, method) ? paidForTest : 0;
  if (refund > 0) numbers.parts.push({ label: 'refund', cents: -refund });

  numbers.cost = paidForTest + activation - refund;
  numbers.costUsd = toDollars(numbers.cost, feeRate);
  numbers.per1k = costPerThousand(numbers.costUsd, maxLossUsd);

  // The test is paid for again at every try: the first time at the price of today, after that at
  // the price of a buyer who comes back. The fee after passing is paid once.
  numbers.tries = method.tries ? calculateTries(plan, method.tries) : 1;
  if (numbers.tries === null) return numbers;
  const paidForFurtherTries = Math.round(numbers.priceAgain * months * (numbers.tries - 1));
  const paidForAllTries = paidForTest + paidForFurtherTries;
  // Cash that comes back is the fee of the try that passes. That is the first try once in so many
  // times and a later one otherwise: on average, what all tries cost divided by the tries.
  const cashBack = refund > 0 ? Math.round(paidForAllTries / numbers.tries) : 0;
  numbers.untilFunded = paidForAllTries + activation - cashBack;
  numbers.untilFundedUsd = toDollars(numbers.untilFunded, feeRate);
  numbers.base = method.perMaxLoss
    ? costPerThousand(numbers.untilFundedUsd, maxLossUsd)
    : numbers.untilFundedUsd;
  return numbers;
}

/** An amount in US dollar cents. Null when there is no rate for its currency. */
function toDollars(cents: number, rate: number | undefined): number | null {
  if (rate === undefined) return null;
  if (rate === 1) return cents;
  return Math.round(cents * rate);
}

/** How many months of the price count: as many as the method says for a monthly plan, else one. */
function countedMonths(plan: Plan, method: Method): number {
  const isMonthly = knownValue(plan.facts, 'pricingModel') === 'monthly';
  return isMonthly ? method.monthsCounted : 1;
}

/** Whether the price of the test comes back in a way that the method takes off the cost. */
function isRefundCounted(plan: Plan, method: Method): boolean {
  const refund = knownValue(plan.facts, 'refund');
  return refund !== undefined && method.refundsCounted.includes(refund);
}

/**
 * An amount for every $1,000 you may lose. Null when the amount or the max loss is not known.
 * `amountUsd`: the cost, or the fees until funded.
 */
function costPerThousand(amountUsd: number | null, maxLossUsd: number | null): number | null {
  // A max loss of zero cannot be divided by.
  if (amountUsd === null || maxLossUsd === null || maxLossUsd === 0) return null;
  return Math.round((amountUsd * THOUSAND_DOLLARS) / maxLossUsd);
}
