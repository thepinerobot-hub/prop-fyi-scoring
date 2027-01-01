/**
 * The records the sums read, with only the parts they read. A record that carries more than this
 * fits as well.
 *
 * Every amount of money is in whole cents. A time is written as "2026-12-28T04:10:00.000Z", a day
 * as "2026-12-28".
 */

// ---------- A fact about a plan ----------

/**
 * What is known about a fact.
 *
 * - "known": the firm says it, and the value is held.
 * - "none": the firm has no such rule or fee.
 * - "not_published": somebody looked, and the firm does not say.
 * - "not_applicable": the question makes no sense for this plan.
 * - "not_checked": nobody has looked yet. This says nothing about the firm, so it never counts for
 *   or against a plan.
 */
export type FactState = 'known' | 'none' | 'not_published' | 'not_applicable' | 'not_checked';

/** One value about a plan, with its state. */
export interface Fact<T = unknown> {
  /** What is known: the value, that there is none, or why there is no answer. */
  state: FactState;
  /** Null unless the state is "known". */
  value: T | null;
  /** When it last changed. Null or left out: it never did. Only read for the list price. */
  lastChangedAt?: string | null | undefined;
}

/**
 * The value of each fact the sums look at. Eight are read as values. The others are only counted:
 * a plan needs enough of the core facts answered before it gets a place.
 */
export interface PlanValues {
  /** Paid once, every month until you pass, or mostly after you pass. */
  pricingModel: 'one_time' | 'monthly' | 'pay_later';
  /** Cents, before any code. For a monthly plan: one month. */
  listPrice: number;
  /** Cents, paid once after passing. */
  activationFee: number;
  /** When the price comes back, and in what form. */
  refund: 'cash_on_pass' | 'with_first_payout' | 'with_later_payout' | 'credit';
  /** Percent of the account's size that each phase of the test has to make: [8, 5]. */
  profitTargets: number[];
  /** Cents: the most the account can lose before it is closed. */
  maxLoss: number;
  /** Never moves, moves up one time, or trails the profits once a day or tick by tick. */
  drawdownType: 'static' | 'once' | 'end_of_day' | 'intraday';
  /** Days between payouts. "not_applicable" means the product pays out once and then ends. */
  payoutEvery: number;
  // Core facts that are only counted. Their values are never read here.
  minDays: unknown;
  timeLimit: unknown;
  dailyLoss: unknown;
  firstPayout: unknown;
  split: unknown;
  consistency: unknown;
}

/** The name of a fact: "listPrice", "maxLoss". */
export type PlanField = keyof PlanValues;

/** The facts of a plan that the sums look at. */
export type PlanFacts = { [Field in PlanField]: Fact<PlanValues[Field]> };

/** The names of the 13 core facts: a plan needs enough of them answered before it gets a place. */
export const CORE_FIELDS: PlanField[] = [
  'listPrice',
  'activationFee',
  'refund',
  'profitTargets',
  'minDays',
  'timeLimit',
  'maxLoss',
  'drawdownType',
  'dailyLoss',
  'firstPayout',
  'payoutEvery',
  'split',
  'consistency',
];

// ---------- A plan ----------

/** What is traded: "futures". Only plans of one market are compared. */
export type Market = string;

/** How many phases the test has: "1-step", "2-step", or "instant". */
export type PlanType = string;

/** What says which plan it is. */
export interface PlanIdentity {
  /** The plan's id. It never changes. */
  id: string;
  /** The slug of the firm that sells it. */
  firm: string;
  /** The plan line, as a code names it. All sizes of a line share it. */
  slug: string;
  /** The market it is ranked in. */
  market: Market;
  /** The type of plan. */
  type: PlanType;
  /** Account size in whole units of the currency: 50000 is a $50,000 account. */
  size: number;
  /** The currency of the account: "USD". */
  currency: string;
  /** The currency of the fees, where the firm charges in another one than the account is in. */
  feeCurrency?: string | undefined;
}

/** One account of one size that a firm sells. */
export interface Plan extends PlanIdentity {
  /** False once the firm has taken it off sale. */
  onSale: boolean;
  /** Since when its page cannot be read. Null: it can. */
  staleSince: string | null;
  /** What is known about it. */
  facts: PlanFacts;
}

// ---------- A discount code ----------

/** What a firm's own checkout showed for one plan with a code. */
export interface Proof {
  /** When it was tested. */
  at: string;
  /** The price with the code, in cents. */
  after: number;
}

/** A discount code. */
export interface Code {
  /** The code's id. */
  id: string;
  /** The slug of the firm it is for. */
  firm: string;
  /** The word a trader types at the checkout. */
  code: string;
  /** What it takes off in percent. Null when it takes off an amount. */
  percentOff: number | null;
  /** What it takes off as a fixed amount in cents. Null when it takes off a percent. */
  centsOff: number | null;
  /** Another share for some plan lines ("access": 40), or for one size of a line ("access@25000"). */
  percentBySlug?: Record<string, number> | undefined;
  /**
   * The plans it is for. When `all` is false, a plan must fit every list that is not empty. With
   * all three lists empty the code is for no plan.
   */
  appliesTo: { all: boolean; planSlugs: string[]; sizes: number[]; types: PlanType[] };
  /** What is known about it today. */
  status: 'works' | 'untested' | 'failed' | 'ended';
  /** When it was first seen. */
  firstSeenAt: string;
  /** When it ends or ended. Null: no end is known. */
  endsAt: string | null;
  /** The plans a checkout has shown this code on, by plan id. Only these lower a ranked price. */
  proofs?: Record<string, Proof> | undefined;
  /** The plans whose checkout showed the full price with the code in it, with the time. */
  noEffect?: Record<string, string> | undefined;
  /**
   * True: the site earns when somebody buys with this code. Such a code never lowers the price a plan
   * is ranked on, however much it takes off. Left out: nobody earns by it.
   */
  paysTheSite?: boolean | undefined;
  /**
   * True: it works only for someone who has not bought from the firm before. It lowers the first
   * try of a test and no further one. Left out: it works every time.
   */
  newCustomersOnly?: boolean | undefined;
}

// ---------- A firm ----------

/** Where a firm stands. Plans of a firm that is "not_ranked" or "closed" get no place. */
export type FirmStatus = 'listed' | 'caution' | 'not_ranked' | 'closed';

/**
 * How well a firm's payouts are proven, from the strongest to none.
 *
 * - "audited": someone outside the firm checked its payouts.
 * - "seen_lately": an outside tracker saw a payout on a public ledger, a short time ago.
 * - "seen": the same, but longer ago.
 * - "own_figure": only the firm's own claim, with a figure in it.
 * - "none": nothing of the above.
 */
export type PayoutProof = 'audited' | 'seen_lately' | 'seen' | 'own_figure' | 'none';
