/**
 * How prop.fyi prices, scores and orders the plans of prop firms. Pure sums, from records to
 * numbers: nothing here talks to a network or a database, or asks for the time.
 *
 * In the order to read them:
 *
 *   records.ts          what the sums have to know about a plan, a code and a firm
 *   method.ts           every setting of the method, version by version
 *   facts.ts            how a fact about a plan is turned into a number the sums can use
 *   codes.ts            a discount code as the firm advertises it: which plans, how much off
 *   code-proofs.ts      what a checkout showed for a code, and how long that holds
 *   codes-for-plan.ts   the code that counts for a plan, and the ones that are only advertised
 *   tries.ts            how often a test is bought until it is passed, on even odds
 *   cost.ts             what a plan costs to pass, part by part, and what the order starts from
 *   score.ts            what a firm's payout proof and reviews add to that, the score, places
 *   unranked.ts         the reasons a plan is listed without a position
 *   rank.ts             all of it together: every plan in its group, in order
 *   scenario.ts         the cost calculator: what a plan costs when you fail or need more months
 *   text.ts             two small helpers for texts
 *
 * This folder stands on its own: it imports nothing from outside, and no library.
 *
 * Two files are not in the list below, and are imported by an address of their own: `records.ts`
 * (`prop-fyi-scoring/records`), and `scenario.ts` (`prop-fyi-scoring/scenario`), which only the
 * calculator on the site needs.
 */
export {
  DAY_MS,
  METHOD,
  METHOD_1,
  METHOD_2,
  METHOD_2_1,
  METHOD_2_2,
  METHOD_2_3,
  METHOD_2_4,
  METHOD_3,
  type Method,
  type ScoreSettings,
  type TriesSettings,
} from './method.ts';
export { countAnsweredCoreFacts, isAnswered } from './facts.ts';
export { isCodeForPlan, isLive, priceWith, findAdvertisedShare } from './codes.ts';
export { isCounted, findProof, noEffectOn, provenPlanIds } from './code-proofs.ts';
export { findAdvertisedCodes } from './codes-for-plan.ts';
export { calculateTries } from './tries.ts';
export { DOLLARS, calculatePlanNumbers, type CostPart, type Rates } from './cost.ts';
export {
  calculateCountedCost,
  calculateFirmPoints,
  findPayoutProof,
  assignPlaces,
  calculateReviewMargin,
  calculateReviewPoints,
  calculateScore,
} from './score.ts';
export { UNRANKED_TEXT } from './unranked.ts';
export { groupKey, rankAll, type RankedFirm, type RankGroup, type RankRow } from './rank.ts';
