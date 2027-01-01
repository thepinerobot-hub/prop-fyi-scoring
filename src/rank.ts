/**
 * The ranking: every plan on sale in its group, in order.
 *
 * A group is one market, one type of plan and one account size, such as "futures/1-step/50k". Only
 * plans of the same group are compared. For each group:
 *
 *   1. work out the numbers of every plan (`cost.ts`): its cost, the tries its test takes on even
 *      odds (`tries.ts`), and what the order starts from
 *   2. set aside the plans that get no position, each with its reason (`unranked.ts`)
 *   3. put the others in order by cost
 *   4. when enough firms are left, give places: by the score (`score.ts`), or by the cost alone
 *      under a method without a score
 *   5. list the ranked plans first and the others after them
 */
import type { Code, FirmStatus, Market, Plan, PlanType } from './records.ts';
import { compareText, sizeSlug } from './text.ts';
import { DOLLARS, calculatePlanNumbers, type PlanNumbers, type Rates } from './cost.ts';
import { countAnsweredCoreFacts } from './facts.ts';
import type { Method, ScoreSettings } from './method.ts';
import {
  calculateCountedCost,
  calculateFirmPoints,
  assignPlaces,
  calculateScore,
  type Margins,
  type TrustFacts,
} from './score.ts';
import { findUnrankedReason, type Unranked } from './unranked.ts';

/** What the ranking has to know about a firm. */
export interface RankedFirm extends TrustFacts {
  readonly slug: string;
  readonly name: string;
  readonly status: FirmStatus;
}

/** One plan in a ranking: its numbers, and where it stands. */
export interface RankRow extends PlanNumbers {
  planId: string;
  firm: string;
  position: number | null;
  /**
   * Another plan shares its place: the same cost, or with a score, a counted cost too close to tell
   * apart. Never since version 2.4.
   */
  tied: boolean;
  /**
   * From 0 to 100, to one decimal: the lowest counted cost of the ranking against this one. Null
   * without a place, and under a method that orders by cost alone.
   */
  score: number | null;
  /**
   * What the plan counts as in the order, in dollar cents: what the order starts from (`base`) with
   * the margins on top. Since version 3 that is an amount for each $1,000 of max loss.
   */
  counted: number | null;
  /** What the order adds to the cost, in percent. */
  margins: Margins | null;
  /** Why it has no position. Null for a plan that can have one. */
  unranked: Unranked | null;
  /** How many of its 13 core facts are answered. */
  coreKnown: number;
  /** We cannot read its page at the moment. */
  stale: boolean;
}

/** The ranking of one group. */
export interface RankGroup {
  key: string;
  market: Market;
  type: PlanType;
  size: number;
  /** The version of the method that made it. */
  method: string;
  /** How many firms have a plan that can get a position. */
  firms: number;
  /** Too few firms for positions: shown as a plain list. */
  thin: boolean;
  /**
   * The lowest counted cost above zero in this group, in dollar cents: what a score of 100 stands
   * for. Null without a score.
   */
  best: number | null;
  rows: RankRow[];
}

/** Everything a ranking is made from. */
interface RankInput {
  plans: readonly Plan[];
  firms: readonly RankedFirm[];
  codes: readonly Code[];
  method: Method;
  now: string;
  /** Left out: only dollar plans can be ranked. */
  rates?: Rates;
}

/** The input, with what is looked up for every plan ready at hand. */
interface RankContext {
  firmBySlug: ReadonlyMap<string, RankedFirm>;
  codesByFirm: ReadonlyMap<string, readonly Code[]>;
  method: Method;
  now: string;
  rates: Rates;
}

/** The name of a plan's group: "futures/1-step/50k". It is also part of the group's address. */
export function groupKey(plan: Pick<Plan, 'market' | 'type' | 'size'>): string {
  return `${plan.market}/${plan.type}/${sizeSlug(plan.size)}`;
}

/**
 * Every group, each already in order. The same input always gives the same output. Fails when a
 * plan belongs to a firm that is not in the input.
 */
export function rankAll(input: RankInput): RankGroup[] {
  const context: RankContext = {
    firmBySlug: new Map(input.firms.map((firm) => [firm.slug, firm])),
    codesByFirm: Map.groupBy(input.codes, (code) => code.firm),
    method: input.method,
    now: input.now,
    rates: input.rates ?? DOLLARS,
  };
  const plansOnSale = input.plans.filter((plan) => plan.onSale);

  const groups: RankGroup[] = [];
  for (const [key, plans] of Map.groupBy(plansOnSale, groupKey)) {
    groups.push(rankGroup(key, plans, context));
  }
  return groups.sort(
    (a, b) => compareText(a.market, b.market) || compareText(a.type, b.type) || a.size - b.size,
  );
}

/** Ranks the plans of one group. `plans` holds at least one plan. */
function rankGroup(key: string, plans: readonly Plan[], context: RankContext): RankGroup {
  const { method } = context;
  const rows = plans.map((plan) => rowWithoutPlace(plan, context));
  const ranked = rows.filter((row) => row.unranked === null);
  const others = rows.filter((row) => row.unranked !== null);
  ranked.sort((a, b) => compareCost(a, b, context));
  others.sort((a, b) => compareNames(a, b, context));

  const firms = new Set(ranked.map((row) => row.firm)).size;
  const thin = firms < method.minFirms;
  let best: number | null = null;
  if (!thin) {
    if (method.order === 'score' && method.score) {
      best = placeByScore(ranked, method.score, context);
    } else {
      placeByCost(ranked);
    }
  }

  const { market, type, size } = plans[0]!;
  return {
    key,
    market,
    type,
    size,
    method: method.version,
    firms,
    thin,
    best,
    rows: [...ranked, ...others],
  };
}

/**
 * The row of one plan, with its numbers and the reason it gets no position, if there is one. The
 * place and the score are filled in later, once the whole group is known.
 */
function rowWithoutPlace(plan: Plan, context: RankContext): RankRow {
  const { method, now, rates } = context;
  const firm = context.firmBySlug.get(plan.firm);
  if (!firm) throw new Error(`plan ${plan.id} points to an unknown firm`);

  const numbers = calculatePlanNumbers(
    plan,
    context.codesByFirm.get(plan.firm) ?? [],
    method,
    rates,
    now,
  );
  const answeredCoreFacts = countAnsweredCoreFacts(plan.facts);
  const unranked = findUnrankedReason(
    {
      plan,
      firmStatus: firm.status,
      numbers,
      coreKnown: answeredCoreFacts,
      accountRate: rates[plan.currency],
    },
    method,
    now,
  );
  return {
    planId: plan.id,
    firm: plan.firm,
    ...numbers,
    position: null,
    tied: false,
    score: null,
    counted: null,
    margins: null,
    unranked,
    coreKnown: answeredCoreFacts,
    stale: plan.staleSince !== null,
  };
}

/**
 * Puts the rows in order by counted cost and fills in their margins, counted cost, score and place.
 * Changes the list and the rows it is given, which come in ordered by cost. Gives back the lowest
 * counted cost above zero, or 0 when every plan is free.
 */
function placeByScore(ranked: RankRow[], settings: ScoreSettings, context: RankContext): number {
  for (const row of ranked) {
    // Never null here: `calculateFirmPoints` has an answer under every method with score settings.
    const points = calculateFirmPoints(
      context.firmBySlug.get(row.firm)!,
      context.method,
      context.now,
    )!;
    row.margins = points.margins;
    // Never null here: a plan without it was set aside with its reason (`unranked.ts`).
    row.counted = calculateCountedCost(row.base!, row.margins);
  }
  // The lowest counted cost first. The same counted cost: the order by cost.
  ranked.sort((a, b) => a.counted! - b.counted! || compareCost(a, b, context));

  const countedCosts = ranked.map((row) => row.counted!);
  const best = countedCosts.find((counted) => counted > 0) ?? 0;
  const placeOfRow = assignPlaces(countedCosts, settings.tieWithin);
  for (const [index, row] of ranked.entries()) {
    row.score = calculateScore(row.counted!, best);
    row.position = placeOfRow[index]!.position;
    row.tied = placeOfRow[index]!.tied;
  }
  return best;
}

/**
 * Fills in the places when the cost alone decides. Changes the rows it is given, which come in
 * ordered by cost. Plans of the same cost share a place, and the next one skips the places they
 * use: 1, 2, 2, 4.
 */
function placeByCost(ranked: readonly RankRow[]): void {
  for (const [index, row] of ranked.entries()) {
    const previous = ranked[index - 1];
    const next = ranked[index + 1];
    const sharesWithPrevious = previous?.costUsd === row.costUsd;
    row.position = previous && sharesWithPrevious ? previous.position : index + 1;
    row.tied = sharesWithPrevious || next?.costUsd === row.costUsd;
  }
}

/**
 * The order by cost, for plans that can be ranked. Same cost: the lower cost per $1,000 of max loss
 * first, then the firm's name, then the plan's id.
 *
 * The site's own script puts a ranking in the same order when a price moves on an open page. A
 * change here has to be made there too.
 */
function compareCost(a: RankRow, b: RankRow, context: RankContext): number {
  // Two plans without a cost per $1,000 give no number here (NaN), which counts as "equal".
  return (
    a.costUsd! - b.costUsd! ||
    (a.per1k ?? Infinity) - (b.per1k ?? Infinity) ||
    compareNames(a, b, context)
  );
}

/** The order by the firm's name, then by the plan's id. */
function compareNames(a: RankRow, b: RankRow, context: RankContext): number {
  const firmA = context.firmBySlug.get(a.firm)!;
  const firmB = context.firmBySlug.get(b.firm)!;
  return compareText(firmA.name, firmB.name) || compareText(a.planId, b.planId);
}
