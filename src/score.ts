/**
 * The score: how the cost of a plan and what can be checked about its firm become one order.
 *
 * A plan is put in order by its counted cost: what the order starts from (`cost.ts`), plus a margin
 * in percent for the kind of payout proof its firm has, plus one for weak reviews. Nothing here
 * depends on another plan, so a plan's counted cost only moves when its own price, its own rules or
 * its own firm's proof do. The score is how a plan stands against the lowest counted cost in its
 * ranking.
 *
 * The steps, in the order of this file:
 *
 *   1. what we know about the firm: its kind of payout proof, and its review points
 *   2. the margins that follow from them
 *   3. the counted cost, the score and the places
 *
 * Pure sums. The same functions run when the pages are built and in the browser when a price moves.
 */
import type { PayoutProof } from './records.ts';
import { DAY_MS, type Method, type ScoreSettings } from './method.ts';

/** What a firm's record says about payouts and reviews, as far as the score needs it. */
export interface TrustFacts {
  /** Payouts an outside tracker saw on a public ledger. `latest`: the day of the last one. */
  tracked?: { latest: string } | undefined;
  /**
   * What is said about the firm's payouts: by the firm itself ("claim"), on a public ledger, or by
   * somebody who checked from outside. `figure`: the claim gives an amount or a number of payouts.
   */
  payoutFacts?:
    | readonly { kind: 'claim' | 'onchain' | 'outside_check'; figure?: boolean | undefined }[]
    | undefined;
  /**
   * Review scores. Only the first one is used. `date`: the day we read it. `withheld`: the review
   * site has taken the score down.
   */
  outsideReviews?:
    | readonly {
        source: string;
        score: number;
        outOf: number;
        count: number;
        date?: string | undefined;
        withheld?: boolean | undefined;
      }[]
    | undefined;
}

/**
 * What the order adds to a plan's cost, in percent: for its firm's payout proof and its reviews.
 */
export interface Margins {
  payouts: number;
  reviews: number;
}

/** What the order takes from a firm. */
interface FirmPoints {
  /** The kind of payout proof it has. */
  proof: PayoutProof;
  /** What that and its reviews add to the cost of its plans. */
  margins: Margins;
  /** Its review points, from 0 to 100. */
  reviewPoints: number;
}

/** Review scores are compared as stars out of five, whatever scale the review site uses. */
const STARS = 5;

// ---------- 1. What we know about the firm ----------

/** The strongest kind of payout proof a firm has today. */
export function findPayoutProof(
  firm: TrustFacts,
  settings: ScoreSettings,
  now: string,
): PayoutProof {
  const payoutFacts = firm.payoutFacts ?? [];
  if (payoutFacts.some((fact) => fact.kind === 'outside_check')) return 'audited';

  if (firm.tracked) {
    const daysSincePayout = daysSince(firm.tracked.latest, now);
    if (daysSincePayout <= settings.latelyDays) return 'seen_lately';
    if (daysSincePayout <= settings.seenDays) return 'seen';
    // Longer ago than that, the tracker no longer proves anything. What the firm says is then left.
  }

  const givesOwnFigure = payoutFacts.some((fact) => fact.kind === 'claim' && fact.figure);
  return givesOwnFigure ? 'own_figure' : 'none';
}

/**
 * Review points, from 0 to 100. The average is pulled towards a fixed start, the more the fewer
 * reviews there are, so 4.9 from 12 reviews does not beat 4.6 from 9,000. No reviews at all is the
 * start itself. A score the review site has taken down gives 0.
 *
 * With `now`: a score last read more than `reviewDays` ago is no score. Without it, age is not
 * looked at.
 */
export function calculateReviewPoints(
  firm: TrustFacts,
  settings: ScoreSettings,
  now?: string,
): number {
  const review = currentReview(firm, settings, now);
  if (review?.withheld) return 0;

  const start = settings.reviewStart;
  const count = review ? review.count : 0;
  const stars = review ? (review.score / review.outOf) * STARS : 0;
  const pulledStars = (count * stars + start.count * start.score) / (count + start.count);

  const { from, to } = settings.reviewScale;
  const points = ((pulledStars - from) / (to - from)) * 100;
  return roundToTenth(Math.min(100, Math.max(0, points)));
}

/** The firm's review score, unless there is none or it was last read too long ago. */
function currentReview(
  firm: TrustFacts,
  settings: ScoreSettings,
  now: string | undefined,
): NonNullable<TrustFacts['outsideReviews']>[number] | undefined {
  const review = firm.outsideReviews?.[0];
  if (!review?.date || !now) return review;
  const isTooOld = daysSince(review.date.slice(0, 10), now) > settings.reviewDays;
  return isTooOld ? undefined : review;
}

// ---------- 2. The margins ----------

/**
 * What weak reviews add, in percent: nothing at 100 review points, all of `reviewMargin` at 0.
 * Always 0 while reviews are switched off.
 */
export function calculateReviewMargin(
  points: number,
  settings: Pick<ScoreSettings, 'reviewMargin'>,
): number {
  return roundToTenth((settings.reviewMargin * (100 - points)) / 100);
}

/** What the order takes from a firm under a method. Null when the method orders by cost alone. */
export function calculateFirmPoints(
  firm: TrustFacts,
  method: Method,
  now: string,
): FirmPoints | null {
  if (!method.score) return null;
  const proof = findPayoutProof(firm, method.score, now);
  const points = calculateReviewPoints(firm, method.score, now);
  return {
    proof,
    margins: {
      payouts: method.score.payoutMargin[proof],
      reviews: calculateReviewMargin(points, method.score),
    },
    reviewPoints: points,
  };
}

// ---------- 3. The counted cost, the score and the places ----------

/**
 * What a plan counts as in the order, in whole cents: what the order starts from, with the margins
 * on top. `base`: the fees until funded for each $1,000 of max loss since version 3, and the cost
 * before it.
 */
export function calculateCountedCost(base: number, margins: Margins): number {
  return Math.round(base * (1 + margins.payouts / 100) * (1 + margins.reviews / 100));
}

/**
 * The score, to one decimal: the lowest counted cost in the ranking is 100, twice as much is 50,
 * four times is 25. `best` is the lowest counted cost above zero. A plan that costs nothing is 100.
 */
export function calculateScore(counted: number, best: number): number {
  if (counted <= 0) return 100;
  return roundToTenth(Math.min(100, (100 * best) / counted));
}

/**
 * Places for counted costs that are already in order, lowest first: 1, 2, 3.
 *
 * Until version 2.3 close plans shared a place. With a number in `tieWithin`, costs within so many
 * percent of the first of their run get its place, and the next one skips the places they use: 1,
 * 1, 3.
 */
export function assignPlaces(
  counted: readonly number[],
  tieWithin: number | null,
): { position: number; tied: boolean }[] {
  if (tieWithin === null) {
    return counted.map((_cost, index) => ({ position: index + 1, tied: false }));
  }
  const positions: number[] = [];
  let firstOfRun = 0;
  for (const [index, cost] of counted.entries()) {
    // Whole cents on both sides, so the same sum gives the same answer wherever it runs.
    if (cost * 100 > counted[firstOfRun]! * (100 + tieWithin)) firstOfRun = index;
    positions.push(firstOfRun + 1);
  }
  return positions.map((position, index) => ({
    position,
    tied: positions[index - 1] === position || positions[index + 1] === position,
  }));
}

/** Whole days from a day ("2026-12-28") to today. The time of `now` is left out. */
function daysSince(day: string, now: string): number {
  return (Date.parse(now.slice(0, 10)) - Date.parse(day)) / DAY_MS;
}

/** Rounds to one decimal. */
function roundToTenth(value: number): number {
  return Math.round(value * 10) / 10;
}
