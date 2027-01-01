/**
 * What a plan costs. The cost answers one question: what do you pay to get funded if you pass first
 * time? It is the price of today, plus the months that count, plus the activation fee, minus money
 * that comes back in cash on passing.
 *
 * All amounts are whole cents. The parts of the sum are kept with it, so anyone can redo it.
 */
import type { Code, Plan } from './records.ts';
import { findBestCode } from './codes-for-plan.ts';
import { chargedAmount, knownValue } from './facts.ts';
import type { Method } from './method.ts';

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
    cost: null,
    costUsd: null,
    converted: false,
    per1k: null,
    maxLossUsd,
    parts: [],
  };
  const listPrice = knownValue(plan.facts, 'listPrice');
  if (listPrice === undefined) return numbers;

  const listSince = plan.facts.listPrice.lastChangedAt;
  const best = findBestCode(codes, plan, listPrice, method, now, listSince);
  const priceToday = best ? best.price : listPrice;
  const months = countedMonths(plan, method);

  numbers.priceToday = priceToday;
  numbers.codeId = best ? best.code.id : null;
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

/** The cost for every $1,000 you may lose. Null when the cost or the max loss is not known. */
function costPerThousand(costUsd: number | null, maxLossUsd: number | null): number | null {
  // A max loss of zero cannot be divided by.
  if (costUsd === null || maxLossUsd === null || maxLossUsd === 0) return null;
  return Math.round((costUsd * THOUSAND_DOLLARS) / maxLossUsd);
}
