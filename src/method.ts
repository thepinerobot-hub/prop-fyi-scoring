/**
 * The ranking method. A method is data: a version number and its settings. The sums that use them
 * are in the other files of this folder.
 *
 * Version 1 never saw which firm a plan belongs to, except to count firms in a group. Since version
 * 2 a plan's place also depends on what can be checked about its firm's payouts, by one rule that
 * is the same for every firm.
 *
 * A change to the method is a new version. The old ones stay here, so an old ranking can be made
 * again. Each version is written as the one before it plus what changed. METHOD.md gives the reason
 * for every number.
 */
import type { PayoutProof } from './records.ts';

/** One day in milliseconds, the unit in which JavaScript counts time. */
export const DAY_MS = 86_400_000;

/** The settings of the score: what is added to a plan's cost for what we know about its firm. */
export interface ScoreSettings {
  /**
   * What the order adds to a plan's cost, in percent, for the kind of payout proof its firm has.
   */
  readonly payoutMargin: Readonly<Record<PayoutProof, number>>;
  /** A payout that an outside tracker saw this many days ago, or less, counts as "lately". */
  readonly latelyDays: number;
  /** After this many days without a payout seen, the tracker's figures no longer count as proof. */
  readonly seenDays: number;
  /**
   * The most that weak reviews add to a plan's cost, in percent. 0: reviews are switched off,
   * neither counted nor shown.
   */
  readonly reviewMargin: number;
  /** A review score that was last read more than this many days ago no longer counts. */
  readonly reviewDays: number;
  /** Reviews: the score a firm starts from, and how many reviews that start weighs as much as. */
  readonly reviewStart: { readonly score: number; readonly count: number };
  /** The review scores that give 0 points and 100 points. */
  readonly reviewScale: { readonly from: number; readonly to: number };
  /**
   * Plans whose counted costs are this close, in percent, share a place. Null: every plan has a
   * place of its own, however close another one is (since version 2.4).
   */
  readonly tieWithin: number | null;
}

/** One version of the method: all the settings that decide a plan's cost, place and score. */
export interface Method {
  /** The name of the version, such as "2.3". */
  readonly version: string;
  /** The day the version was made. */
  readonly since: string;
  /** Months of a monthly plan that count towards the cost. */
  readonly monthsCounted: number;
  /** Refunds that lower the cost. Money that only comes back later is shown, not counted. */
  readonly refundsCounted: readonly (
    'cash_on_pass' | 'with_first_payout' | 'with_later_payout' | 'credit'
  )[];
  /** Core facts a plan needs before it gets a position, out of 13. */
  readonly minCoreFacts: number;
  /** Firms a group needs before anyone gets a position. */
  readonly minFirms: number;
  /**
   * Days a checkout test keeps a code counting. An advertised code that no checkout has shown never
   * counts.
   */
  readonly proofDays: number;
  /** Days after which a plan we can no longer read leaves the ranking. */
  readonly staleDays: number;
  /**
   * Whether a product that pays out once and then ends gets a position: a trial with one small
   * reward, a challenge for one fixed prize. Since version 2.2 it is listed without one.
   */
  readonly onePayoutRanked: boolean;
  /**
   * How far an account in another currency may be from the size of its group and still be ranked
   * there: in percent of that size, at the day's rate. A group is named by a number of dollars.
   * Null: an account is ranked by its number whatever it is worth (up to version 2.2).
   */
  readonly sizeWithin: number | null;
  /** Days a changed value stays marked. */
  readonly changedDays: number;
  /** What puts the plans of a group in order: the cost alone, or the score. */
  readonly order: 'cost' | 'score';
  /** The settings of the score. Only with order "score". */
  readonly score?: ScoreSettings;
}

// The site publishes the settings of the method in the order they are written here. Keep the order.

/** Version 1, 27 December 2026: the lowest cost of passing comes first, and nothing else counts. */
export const METHOD_1: Method = {
  version: '1.0',
  since: '2026-12-27',
  monthsCounted: 1,
  refundsCounted: ['cash_on_pass'],
  minCoreFacts: 9,
  minFirms: 4,
  proofDays: 14,
  staleDays: 7,
  onePayoutRanked: true,
  sizeWithin: null,
  changedDays: 7,
  order: 'cost',
};

/** The score as version 2.0 set it. */
const SCORE_2_0: ScoreSettings = {
  // An accountant's report or payouts seen lately are the best proof there is, so they add nothing.
  // No proof at all adds the most, and is still a margin: it does not prove that a firm never pays.
  payoutMargin: { audited: 0, seen_lately: 0, seen: 10, own_figure: 20, none: 35 },
  // The tracker's own window for recent payouts.
  latelyDays: 30,
  // A quarter of a year without a payout seen.
  seenDays: 90,
  // Reviews are built in and switched off in this version.
  reviewMargin: 0,
  reviewDays: 30,
  // The review site's own start value. It weighs 100 reviews, so a handful cannot carry a firm.
  reviewStart: { score: 3.5, count: 100 },
  // Nearly every firm sits between 4.2 and 4.8. The scale is fixed and not stretched to the firms
  // we hold, so a firm's points do not move when another firm's do.
  reviewScale: { from: 3, to: 5 },
  tieWithin: 2,
};

/**
 * Version 2, 28 December 2026: the cost of passing, plus a margin for what cannot be checked about
 * the firm's payouts. The trade between cost and payout proof was fixed before any ranking was
 * looked at. Reviews are built in and switched off in this version. METHOD.md gives the reason for
 * every number.
 */
export const METHOD_2: Method = {
  ...METHOD_1,
  version: '2.0',
  since: '2026-12-28',
  order: 'score',
  score: SCORE_2_0,
};

/**
 * Version 2.1, 28 December 2026: review scores count. Weak reviews add up to 15% to what a plan
 * counts as. The scores are the ones another site lists for each firm, read once a day. Everything
 * else is version 2.0.
 */
export const METHOD_2_1: Method = {
  ...METHOD_2,
  version: '2.1',
  score: { ...SCORE_2_0, reviewMargin: 15 },
};

/**
 * Version 2.2, 28 December 2026: a product that pays out once and then ends gets no position. A
 * trial for a few dollars with one small reward is not an account a trader keeps, and it stood
 * first among such accounts. It is still listed, with the reason. Everything else is version 2.1.
 */
export const METHOD_2_2: Method = { ...METHOD_2_1, version: '2.2', onePayoutRanked: false };

/**
 * Version 2.3, 29 December 2026: an account in another currency is ranked with dollar accounts of
 * the same number only while it is worth about as much, within 25%. A euro account of 100,000 is.
 * The first account in South African rand that was read, 100,000 rand, is worth some 5,600 dollars
 * and would have stood first among accounts of $100,000. It is listed without a position.
 * Everything else is version 2.2.
 */
export const METHOD_2_3: Method = {
  ...METHOD_2_2,
  version: '2.3',
  since: '2026-12-29',
  sizeWithin: 25,
};

/**
 * Version 2.4, 1 January 2027: every plan has a place of its own. Until then plans whose counted
 * costs were within 2% shared one: two of them stood ninth, and nobody tenth. The order of the
 * plans is the one of version 2.3. Only the numbers are others.
 */
export const METHOD_2_4: Method = {
  ...METHOD_2_3,
  version: '2.4',
  since: '2027-01-01',
  score: { ...METHOD_2_3.score!, tieWithin: null },
};

/** The method the site runs on. */
export const METHOD: Method = METHOD_2_4;
