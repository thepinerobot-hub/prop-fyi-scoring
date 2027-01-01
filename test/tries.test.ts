/**
 * Version 3 of the method: the tries a test takes on even odds, the fees until funded, and what
 * each $1,000 of max loss costs. The plans of the helpers are $50,000 accounts with a max loss of
 * $2,000 that never moves, a target of 8% ($4,000) and a price of $100.
 */
import { describe, expect, test } from 'vitest';
import {
  METHOD_2_3,
  METHOD_3,
  DOLLARS,
  calculatePlanNumbers,
  calculateTries,
  rankAll,
  type RankedFirm,
} from '../src/index.ts';
import { code, firms, NOW, plan } from './helpers.ts';

const settings = METHOD_3.tries!;
const tries = (...given: Parameters<typeof plan>) => calculateTries(plan(...given), settings);
const numbers = (given: Parameters<typeof plan>[1], method = METHOD_3) =>
  calculatePlanNumbers(plan('ann', given), [], method, DOLLARS, NOW);
/** Four firms whose payouts were all seen lately, so that no margin stands in the way. */
const FOUR: RankedFirm[] = firms('ann', 'bob', 'cat', 'dee').map((firm) => ({
  ...firm,
  tracked: { latest: NOW.slice(0, 10) },
  outsideReviews: [{ source: 'x', score: 5, outOf: 5, count: 5_000_000 }],
}));
const run = (plans: Parameters<typeof rankAll>[0]['plans'], method = METHOD_3) =>
  rankAll({ plans, firms: FOUR, codes: [], method, now: NOW })[0]!;

describe('the tries of a test, on even odds', () => {
  test('a max loss that never moves: one plus the target for each dollar of max loss', () => {
    // $4,000 to win against $2,000 to lose: won one time in three.
    expect(tries('a')).toBe(3);
    expect(tries('a', { profitTargets: [4] })).toBe(2);
    expect(tries('a', { profitTargets: [10], maxLoss: 300_000 })).toBe(2.67);
    // One that moves up a single time counts as fixed.
    expect(tries('a', { drawdownType: 'once' })).toBe(3);
  });
  test('every phase has to be won: the tries multiply', () => {
    expect(tries('a', { profitTargets: [4, 4] })).toBe(4);
    expect(tries('a', { profitTargets: [8, 4, 2] })).toBe(9);
  });
  test('a max loss that trails live leaves less room, so the same bet takes more tries', () => {
    // A target as large as the max loss: e tries in place of two.
    expect(tries('a', { profitTargets: [4], drawdownType: 'intraday' })).toBe(2.72);
    expect(tries('a', { profitTargets: [2], drawdownType: 'intraday' })).toBe(1.65);
    // A larger target: the limit stops at the starting balance, and the rest is won as a fixed one.
    expect(tries('a', { profitTargets: [6], drawdownType: 'intraday' })).toBe(4.08);
    expect(tries('a', { profitTargets: [8], drawdownType: 'intraday' })).toBe(5.44);
  });
  test('a max loss that trails once a day stands halfway between the two', () => {
    expect(tries('a', { profitTargets: [4], drawdownType: 'end_of_day' })).toBe(2.36);
    expect(tries('a', { profitTargets: [6], drawdownType: 'end_of_day' })).toBe(3.29);
    expect(calculateTries(plan('a', { drawdownType: 'end_of_day' }), { endOfDay: 0 })).toBe(3);
    expect(calculateTries(plan('a', { drawdownType: 'end_of_day' }), { endOfDay: 1 })).toBe(5.44);
  });
  test('a trailing limit never takes fewer tries than a fixed one, and a higher target never fewer', () => {
    let last = { static: 0, end_of_day: 0, intraday: 0 };
    for (let target = 0.5; target <= 20; target += 0.5) {
      const of = (drawdownType: 'static' | 'end_of_day' | 'intraday') =>
        tries('a', { profitTargets: [target], drawdownType })!;
      const now = { static: of('static'), end_of_day: of('end_of_day'), intraday: of('intraday') };
      expect(now.static).toBeLessThanOrEqual(now.end_of_day);
      expect(now.end_of_day).toBeLessThanOrEqual(now.intraday);
      for (const kind of ['static', 'end_of_day', 'intraday'] as const) {
        expect(now[kind]).toBeGreaterThanOrEqual(last[kind]);
      }
      last = now;
    }
  });
  test('no test, one try: an instant account is funded at once, however its max loss moves', () => {
    expect(tries('a', { profitTargets: 'none' })).toBe(1);
    expect(tries('a', { profitTargets: 'none', drawdownType: 'not_published' })).toBe(1);
    expect(tries('a', { profitTargets: 'not_applicable' })).toBe(1);
  });
  test('a rule the firm does not publish gives no tries, never a guess', () => {
    expect(tries('a', { profitTargets: 'not_published' })).toBeNull();
    expect(tries('a', { drawdownType: 'not_published' })).toBeNull();
    expect(tries('a', { maxLoss: 'not_published' })).toBeNull();
  });
});

describe('what the order starts from since version 3', () => {
  test('the test is paid for at every try, and the sum counts for each $1,000 of max loss', () => {
    // $100 three times is $300, for $2,000 of max loss: $150 for each $1,000.
    expect(numbers({})).toMatchObject({
      cost: 10_000,
      tries: 3,
      untilFunded: 30_000,
      base: 15_000,
    });
    // Twice the room at the same price and the same target: fewer tries, and half of each.
    expect(numbers({ maxLoss: 400_000 })).toMatchObject({
      tries: 2,
      untilFunded: 20_000,
      base: 5_000,
    });
  });
  test('the fee after passing is paid once, on the try that passes', () => {
    // A plan that is mostly paid after passing: $5 three times, then $495.
    expect(numbers({ listPrice: 500, activationFee: 49_500 })).toMatchObject({
      cost: 50_000,
      untilFunded: 51_000,
      base: 25_500,
    });
  });
  test('cash that comes back on passing comes back once', () => {
    expect(numbers({ refund: 'cash_on_pass' })).toMatchObject({ cost: 0, untilFunded: 20_000 });
  });
  test('a code for new customers lowers the first try, and no further one', () => {
    const proven = (id: string, after: number, more = {}) =>
      code('ann', { id, proofs: { x: { at: NOW, after } }, ...more });
    const withCodes = (...codes: ReturnType<typeof code>[]) =>
      calculatePlanNumbers(plan('ann', {}, { id: 'x' }), codes, METHOD_3, DOLLARS, NOW);
    // $60 with a code that always works: three tries at $60.
    expect(withCodes(proven('a', 6_000))).toMatchObject({ priceAgain: 6_000, untilFunded: 18_000 });
    // The same code for new customers only: $60 once, then the list price of $100 twice.
    const once = proven('a', 6_000, { newCustomersOnly: true });
    expect(withCodes(once)).toMatchObject({
      priceToday: 6_000,
      priceAgain: 10_000,
      cost: 6_000,
      untilFunded: 26_000,
    });
    // Another code still works for whoever comes back: $80 for the second and the third try.
    expect(withCodes(once, proven('b', 8_000))).toMatchObject({
      priceToday: 6_000,
      priceAgain: 8_000,
      untilFunded: 22_000,
    });
  });
  test('cash that comes back is the fee of the try that passes, at the price that try had', () => {
    const once = code('ann', {
      id: 'a',
      proofs: { x: { at: NOW, after: 6_000 } },
      newCustomersOnly: true,
    });
    const refunded = plan('ann', { refund: 'cash_on_pass' }, { id: 'x' });
    // $60, then $100 twice: $260. The try that passes is the first one time in three, so on
    // average a third of the $260 comes back.
    expect(calculatePlanNumbers(refunded, [once], METHOD_3, DOLLARS, NOW)).toMatchObject({
      cost: 0,
      untilFunded: 17_333,
    });
  });
  test('the versions before it count every test once, and the fees as they are', () => {
    expect(numbers({}, METHOD_2_3)).toMatchObject({ tries: 1, untilFunded: 10_000, base: 10_000 });
    expect(numbers({ drawdownType: 'not_published' }, METHOD_2_3).base).toBe(10_000);
  });
});

describe('a ranking under version 3', () => {
  /** The place of each plan, by its id. */
  const places = (group: ReturnType<typeof run>) =>
    Object.fromEntries(group.rows.map((row) => [row.planId, row.position]));
  const others = [
    plan('bob', { listPrice: 12_000 }, { id: 'b' }),
    plan('cat', { listPrice: 14_000 }, { id: 'c' }),
    plan('dee', { listPrice: 16_000 }, { id: 'd' }),
  ];

  test('a cheap plan with little room no longer stands before a dearer one with more', () => {
    const tight = plan('ann', { listPrice: 8_000, maxLoss: 100_000 }, { id: 'tight' });
    // $80 for $1,000 of max loss takes five tries: $400 for each $1,000. Bob: $180.
    expect(places(run([tight, ...others]))).toEqual({ b: 1, c: 2, d: 3, tight: 4 });
    expect(places(run([tight, ...others], METHOD_2_3))).toEqual({ tight: 1, b: 2, c: 3, d: 4 });
  });
  test('more room, a lower target or a limit that trails less never moves a plan down', () => {
    const placeOf = (given: Parameters<typeof plan>[1]) =>
      places(run([plan('ann', { listPrice: 13_000, ...given }, { id: 'x' }), ...others])).x!;
    const ladders: Parameters<typeof plan>[1][][] = [
      [100_000, 150_000, 200_000, 300_000, 600_000].map((maxLoss) => ({ maxLoss })),
      [[20], [12], [8], [6], [2]].map((profitTargets) => ({ profitTargets })),
      (['intraday', 'end_of_day', 'static'] as const).map((drawdownType) => ({ drawdownType })),
    ];
    for (const ladder of ladders) {
      const seen = ladder.map(placeOf);
      expect(seen).toEqual(seen.toSorted((a, b) => b - a));
      expect(new Set(seen).size).toBeGreaterThan(1);
    }
  });
  test('what another plan costs or allows never changes what a plan counts as', () => {
    const counted = (given: Parameters<typeof plan>[1]) =>
      run([plan('ann', given, { id: 'x' }), ...others])
        .rows.filter((row) => row.planId !== 'x')
        .map((row) => [row.planId, row.counted]);
    expect(counted({ listPrice: 1, maxLoss: 900_000, profitTargets: [1] })).toEqual(counted({}));
    expect(counted({})).toEqual([
      ['b', 18_000],
      ['c', 21_000],
      ['d', 24_000],
    ]);
  });
  test('a test whose target or kind of max loss the firm does not publish gets no place, with the reason', () => {
    const reason = (given: Parameters<typeof plan>[1]) =>
      run([plan('ann', given, { id: 'x' }), ...others]).rows.find((row) => row.planId === 'x')!
        .unranked;
    expect(reason({ profitTargets: 'not_published' })).toBe('target_unknown');
    expect(reason({ drawdownType: 'not_published' })).toBe('limit_unknown');
    // An instant account has no test, so how its max loss moves is not asked for.
    expect(reason({ profitTargets: 'none', drawdownType: 'not_published' })).toBeNull();
  });
  test('a max loss of nothing gets no place, with or without a test', () => {
    const reason = (given: Parameters<typeof plan>[1], method = METHOD_3) =>
      run([plan('ann', given, { id: 'x' }), ...others], method).rows.find(
        (row) => row.planId === 'x',
      )!.unranked;
    expect(reason({ maxLoss: 0 })).toBe('max_loss_unknown');
    expect(reason({ maxLoss: 0, profitTargets: 'none' })).toBe('max_loss_unknown');
    // The versions before it never divided by the max loss, and still make their rankings.
    expect(reason({ maxLoss: 0 }, METHOD_2_3)).toBeNull();
  });
  test('a rule of the test that nobody has looked at yet says nothing about the firm', () => {
    const unread = plan('ann', {}, { id: 'x' });
    unread.facts.drawdownType = { state: 'not_checked', value: null };
    const row = run([unread, ...others]).rows.find((candidate) => candidate.planId === 'x')!;
    expect(row.unranked).toBe('not_checked');
  });
});
