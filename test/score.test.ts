import { describe, expect, test } from 'vitest';
import {
  METHOD,
  METHOD_1,
  METHOD_2,
  METHOD_2_1,
  METHOD_2_3,
  calculateCountedCost,
  calculateFirmPoints,
  findPayoutProof,
  assignPlaces,
  rankAll,
  calculateReviewMargin,
  calculateReviewPoints,
  calculateScore,
  type RankedFirm,
} from '../src/index.ts';
import { firms, NOW, plan } from './helpers.ts';

const s = METHOD_2.score!;
const day = (n: number) => new Date(Date.parse(NOW) - n * 86_400_000).toISOString().slice(0, 10);
const claim = (figure: boolean) => ({ kind: 'claim' as const, figure });
const run = (
  plans: Parameters<typeof rankAll>[0]['plans'],
  f: readonly RankedFirm[],
  method = METHOD_2,
) => rankAll({ plans, firms: f, codes: [], method, now: NOW });
/** Firms by name, each with what is known about its payouts. */
const withProof = (proof: Record<string, Partial<RankedFirm>>): RankedFirm[] =>
  firms(...Object.keys(proof)).map((f) => ({ ...f, ...proof[f.slug] }));

describe('payout proof', () => {
  test('goes by the kind of proof, from an accountant’s report down to nothing', () => {
    const proof = (f: Parameters<typeof findPayoutProof>[0]) => findPayoutProof(f, s, NOW);
    expect(proof({ payoutFacts: [{ kind: 'outside_check' }], tracked: { latest: day(200) } })).toBe(
      'audited',
    );
    expect(proof({ tracked: { latest: day(0) } })).toBe('seen_lately');
    expect(proof({ tracked: { latest: day(30) } })).toBe('seen_lately');
    expect(proof({ tracked: { latest: day(31) } })).toBe('seen');
    expect(proof({ tracked: { latest: day(90) } })).toBe('seen');
    // A tracker that has seen nothing for three months is no proof any more. What the firm itself says is left.
    expect(proof({ tracked: { latest: day(91) }, payoutFacts: [claim(true)] })).toBe('own_figure');
    expect(proof({ tracked: { latest: day(91) } })).toBe('none');
    expect(proof({ payoutFacts: [claim(false), claim(true)] })).toBe('own_figure');
    // How fast a firm says it pays is not a figure.
    expect(proof({ payoutFacts: [claim(false)] })).toBe('none');
    expect(proof({})).toBe('none');
  });
  test('less proof never adds less, and the best proof adds nothing', () => {
    const m = s.payoutMargin;
    const ladder = [m.audited, m.seen_lately, m.seen, m.own_figure, m.none];
    expect(ladder).toEqual(ladder.toSorted((a, b) => a - b));
    expect([m.audited, m.seen_lately]).toEqual([0, 0]);
    expect(ladder).toEqual([0, 0, 10, 20, 35]);
  });
});

describe('review points', () => {
  const review = (score: number, count: number, more = {}) => ({
    outsideReviews: [{ source: 'Somewhere', score, outOf: 5, count, ...more }],
  });
  test('no reviews is the start, not zero and not a free pass', () => {
    expect(calculateReviewPoints({}, s)).toBe(25);
    expect(calculateReviewPoints(review(5, 0), s)).toBe(25);
  });
  test('a few glowing reviews do not beat many good ones', () => {
    expect(calculateReviewPoints(review(4.9, 12), s)).toBeLessThan(
      calculateReviewPoints(review(4.6, 9_000), s),
    );
    expect(calculateReviewPoints(review(4.6, 9_000), s)).toBeCloseTo(79.4, 1);
  });
  test('a score the review site took down gives nothing', () =>
    expect(calculateReviewPoints(review(4.8, 20_000, { withheld: true }), s)).toBe(0));
  test('another scale is read as stars out of five', () =>
    expect(
      calculateReviewPoints(
        { outsideReviews: [{ source: 'x', score: 9.2, outOf: 10, count: 9_000 }] },
        s,
      ),
    ).toBe(calculateReviewPoints(review(4.6, 9_000), s)));
  test('stays between 0 and 100', () => {
    expect(calculateReviewPoints(review(1, 50_000), s)).toBe(0);
    expect(calculateReviewPoints(review(5, 5_000_000), s)).toBe(100);
  });
  test('a score that was not read again for too long is no score', () => {
    const read = (date: string) => ({
      outsideReviews: [{ source: 'Somewhere', score: 4.8, outOf: 5, count: 20_000, date }],
    });
    expect(
      calculateReviewPoints(read('2026-11-28'), s, '2026-12-28T12:00:00.000Z'),
    ).toBeGreaterThan(85);
    expect(calculateReviewPoints(read('2026-11-27'), s, '2026-12-28T12:00:00.000Z')).toBe(25);
    expect(
      calculateReviewPoints(
        {
          outsideReviews: [
            { source: 'x', score: 0, outOf: 5, count: 0, withheld: true, date: '2026-12-27' },
          ],
        },
        s,
        '2026-12-28T12:00:00.000Z',
      ),
    ).toBe(0);
    expect(
      calculateReviewPoints(
        {
          outsideReviews: [
            { source: 'x', score: 0, outOf: 5, count: 0, withheld: true, date: '2026-10-01' },
          ],
        },
        s,
        '2026-12-28T12:00:00.000Z',
      ),
    ).toBe(25);
  });
  test('added nothing in version 2.0, and add up to 15% since version 2.1', () => {
    expect(s.reviewMargin).toBe(0);
    expect([0, 25, 100].map((p) => calculateReviewMargin(p, s))).toEqual([0, 0, 0]);
    const on = METHOD_2_1.score!;
    expect(on.reviewMargin).toBe(15);
    expect([0, 25, 79.4, 100].map((p) => calculateReviewMargin(p, on))).toEqual([15, 11.3, 3.1, 0]);
  });
});

describe('the counted cost and the score', () => {
  test('a plan counts as its cost with the margins on top, in whole cents', () => {
    expect(calculateCountedCost(10_000, { payouts: 0, reviews: 0 })).toBe(10_000);
    expect(calculateCountedCost(10_000, { payouts: 20, reviews: 0 })).toBe(12_000);
    expect(calculateCountedCost(10_000, { payouts: 35, reviews: 0 })).toBe(13_500);
    expect(calculateCountedCost(5_107, { payouts: 20, reviews: 0 })).toBe(6_128);
    // Both margins: one on top of the other.
    expect(calculateCountedCost(10_000, { payouts: 20, reviews: 10 })).toBe(13_200);
    expect(calculateCountedCost(0, { payouts: 35, reviews: 15 })).toBe(0);
  });
  test('the score is the lowest counted cost against this one: 100 for the lowest, 50 for twice as much', () => {
    expect([10_000, 12_000, 20_000, 40_000, 100_000].map((c) => calculateScore(c, 10_000))).toEqual(
      [100, 83.3, 50, 25, 10],
    );
    // No cap anywhere: a plan at a tenth of another is ten times its score.
    expect(calculateScore(990_000, 9_900)).toBe(1);
    // A plan that costs nothing is the best there is, and the others are measured against the lowest that costs something.
    expect([calculateScore(0, 10_000), calculateScore(10_000, 10_000)]).toEqual([100, 100]);
  });
  test('every counted cost has a place of its own. Until version 2.3 close ones shared one', () => {
    const shown = (costs: number[], within: number | null = 2) =>
      assignPlaces(costs, within).map((p) => `${p.position}${p.tied ? '=' : ''}`);
    // 2% of 10,000 is 200: 10,200 still shares, 10,201 does not. A run is measured from its first plan, so it cannot creep.
    expect(shown([10_000, 10_200, 10_201, 10_400, 10_406, 20_000])).toEqual([
      '1=',
      '1=',
      '3=',
      '3=',
      '5',
      '6',
    ]);
    expect(shown([10_000, 10_000, 10_001], 0)).toEqual(['1=', '1=', '3']);
    expect(shown([0, 0, 5])).toEqual(['1=', '1=', '3']);
    expect(shown([10_000, 10_000, 10_001], null)).toEqual(['1', '2', '3']);
    expect(shown([])).toEqual([]);
  });
});

describe('a ranking by counted cost', () => {
  const four = {
    ann: { tracked: { latest: day(1) } },
    bob: { payoutFacts: [claim(true)] },
    cat: {},
    dee: { payoutFacts: [claim(true)] },
  };
  const prices = (ann: number, bob: number, cat: number, dee: number) => [
    plan('ann', { listPrice: ann }),
    plan('bob', { listPrice: bob }),
    plan('cat', { listPrice: cat }),
    plan('dee', { listPrice: dee }),
  ];

  test('puts proof of payouts next to the price', () => {
    // Ann costs the most of the first three, and is the only one whose payouts were seen by someone outside.
    const [g] = run(prices(13_000, 12_000, 11_000, 40_000), withProof(four));
    expect(g!.best).toBe(13_000);
    expect(
      g!.rows.map((r) => [r.position, r.firm, r.costUsd, r.margins, r.counted, r.score]),
    ).toEqual([
      [1, 'ann', 13_000, { payouts: 0, reviews: 0 }, 13_000, 100],
      [2, 'bob', 12_000, { payouts: 20, reviews: 0 }, 14_400, 90.3],
      // 3% behind Bob: not close enough to share his place.
      [3, 'cat', 11_000, { payouts: 35, reviews: 0 }, 14_850, 87.5],
      [4, 'dee', 40_000, { payouts: 20, reviews: 0 }, 48_000, 27.1],
    ]);
    expect(g!.rows.map((r) => r.tied)).toEqual([false, false, false, false]);
  });
  test('plans far below the others are still told apart', () => {
    // Under the first scale of this method, every plan below half the usual cost got the same points.
    const [g] = run(
      prices(9_900, 20_200, 41_600, 80_000).map((p, i) => ({ ...p, id: `p${i}` })),
      withProof({ ann: four.ann, bob: four.ann, cat: four.ann, dee: four.ann }),
    );
    expect(g!.rows.map((r) => [r.position, r.score])).toEqual([
      [1, 100],
      [2, 49],
      [3, 23.8],
      [4, 12.4],
    ]);
  });
  test('the same plans under version 1 are in order of cost, with no score', () => {
    const [g] = run(prices(13_000, 12_000, 11_000, 40_000), withProof(four), METHOD_1);
    expect(g!.rows.map((r) => [r.position, r.firm, r.score, r.counted])).toEqual([
      [1, 'cat', null, null],
      [2, 'bob', null, null],
      [3, 'ann', null, null],
      [4, 'dee', null, null],
    ]);
    expect(g!.best).toBeNull();
  });
  test('equal counted costs: the cheaper plan first, then the usual order', () => {
    // Bob costs less and counts as the same: 10,000 with 20% on top is Ann's 12,000.
    const [g] = run(
      [
        plan('ann', { listPrice: 12_000 }),
        plan('bob', { listPrice: 10_000 }),
        plan('cat', { listPrice: 30_000 }),
        plan('dee', { listPrice: 30_000 }),
      ],
      withProof(four),
    );
    expect(g!.rows.slice(0, 2).map((r) => [r.position, r.tied, r.firm, r.counted])).toEqual([
      [1, true, 'bob', 12_000],
      [1, true, 'ann', 12_000],
    ]);
  });
  test('since version 2.4 no two plans share a place, and the order is the one there was', () => {
    // Bob counts as the same as Ann and costs less. Cat is 1% behind them.
    const plans = prices(12_000, 10_000, 9_000, 30_000);
    const places = (method: typeof METHOD) =>
      run(plans, withProof(four), method)[0]!.rows.map((r) => [r.position, r.tied, r.firm]);
    expect(places(METHOD_2_3)).toEqual([
      [1, true, 'bob'],
      [1, true, 'ann'],
      [1, true, 'cat'],
      [4, false, 'dee'],
    ]);
    expect(places(METHOD)).toEqual([
      [1, false, 'bob'],
      [2, false, 'ann'],
      [3, false, 'cat'],
      [4, false, 'dee'],
    ]);
  });
  test('too few firms: a plain list in order of cost, with no score and no places', () => {
    const [g] = run(
      [
        plan('ann', { listPrice: 300 }),
        plan('bob', { listPrice: 200 }),
        plan('cat', { listPrice: 100 }),
      ],
      withProof({ ann: four.ann, bob: {}, cat: {} }),
    );
    expect(g).toMatchObject({ thin: true, best: null });
    expect(g!.rows.map((r) => [r.position, r.score, r.firm])).toEqual([
      [null, null, 'cat'],
      [null, null, 'bob'],
      [null, null, 'ann'],
    ]);
  });
  test('showing less about payouts never moves a firm up', () => {
    const ladder: Partial<RankedFirm>[] = [
      { payoutFacts: [{ kind: 'outside_check' }] },
      { tracked: { latest: day(3) } },
      { tracked: { latest: day(60) } },
      { payoutFacts: [claim(true)] },
      {},
    ];
    let last = 0;
    for (const proof of ladder) {
      const [g] = run(prices(12_000, 11_000, 10_000, 13_000), withProof({ ...four, ann: proof }));
      const row = g!.rows.find((r) => r.firm === 'ann')!;
      expect(row.position).toBeGreaterThanOrEqual(last);
      last = row.position!;
    }
  });
  test('raising a price never moves a plan up, and never changes what another plan counts as', () => {
    const others = [
      plan('bob', { listPrice: 12_000 }, { id: 'b' }),
      plan('cat', { listPrice: 18_000 }, { id: 'c' }),
      plan('dee', { listPrice: 25_000 }, { id: 'd' }),
    ];
    let last = 0;
    for (let p = 5_000; p <= 60_000; p += 1_000) {
      const [g] = run([plan('ann', { listPrice: p }, { id: 'x' }), ...others], withProof(four));
      const row = g!.rows.find((r) => r.planId === 'x')!;
      expect(row.position).toBeGreaterThanOrEqual(last);
      last = row.position!;
      expect(
        g!.rows
          .filter((r) => r.planId !== 'x')
          .map((r) => [r.planId, r.counted])
          .sort(),
      ).toEqual([
        ['b', 14_400],
        ['c', 24_300],
        ['d', 30_000],
      ]);
    }
  });
  test('the input order never matters', () => {
    const plans = [
      ...prices(13_000, 12_000, 11_000, 40_000),
      plan('ann', { listPrice: 5_000 }),
      plan('bob', { listPrice: 11_000 }),
    ];
    expect(run([...plans].reverse(), [...withProof(four)].reverse())).toEqual(
      run(plans, withProof(four)),
    );
  });
  test('a firm’s margins are the same for all its plans, whatever they cost', () => {
    const f = withProof(four);
    expect(calculateFirmPoints(f[0]!, METHOD_2, NOW)).toEqual({
      proof: 'seen_lately',
      margins: { payouts: 0, reviews: 0 },
      reviewPoints: 25,
    });
    expect(calculateFirmPoints(f[2]!, METHOD_2, NOW)).toEqual({
      proof: 'none',
      margins: { payouts: 35, reviews: 0 },
      reviewPoints: 25,
    });
    // Since version 2.1 the reviews count: a firm we hold no score for stands at the start.
    expect(calculateFirmPoints(f[2]!, METHOD_2_1, NOW)).toEqual({
      proof: 'none',
      margins: { payouts: 35, reviews: 11.3 },
      reviewPoints: 25,
    });
    expect(
      calculateFirmPoints(
        { ...f[0]!, outsideReviews: [{ source: 'x', score: 4.8, outOf: 5, count: 60_626 }] },
        METHOD_2_1,
        NOW,
      )!.margins,
    ).toEqual({ payouts: 0, reviews: 1.5 });
    expect(
      calculateFirmPoints(
        {
          ...f[0]!,
          outsideReviews: [{ source: 'x', score: 0, outOf: 5, count: 0, withheld: true }],
        },
        METHOD_2_1,
        NOW,
      )!.margins,
    ).toEqual({ payouts: 0, reviews: 15 });
    expect(calculateFirmPoints(f[0]!, METHOD_1, NOW)).toBeNull();
  });
});
