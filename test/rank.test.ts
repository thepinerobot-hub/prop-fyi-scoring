import { describe, expect, test } from 'vitest';
import {
  findAdvertisedCodes,
  METHOD_1,
  METHOD_2_1,
  METHOD_2_2,
  METHOD_2_3,
  calculatePlanNumbers,
  priceWith,
  findAdvertisedShare,
  isCounted,
  rankAll,
  DOLLARS,
} from '../src/index.ts';
import { code, firms, NOW, plan, T0 } from './helpers.ts';

const m = METHOD_1;
const run = (
  plans: Parameters<typeof rankAll>[0]['plans'],
  f: Parameters<typeof rankAll>[0]['firms'],
  codes: Parameters<typeof rankAll>[0]['codes'] = [],
  extra = {},
) => rankAll({ plans, firms: f, codes, method: m, now: NOW, ...extra });
const order = (g: ReturnType<typeof rankAll>[number]) => g.rows.map((r) => [r.position, r.firm]);

describe('what a plan costs if you pass first time', () => {
  const cost = (...a: Parameters<typeof plan>) =>
    calculatePlanNumbers(plan(...a), [], m, DOLLARS, NOW);

  test('one-time price with no extras', () => {
    expect(cost('a')).toMatchObject({ priceToday: 10_000, cost: 10_000, per1k: 5_000 });
  });
  test('adds the activation fee', () => {
    expect(cost('a', { activationFee: 8_900 }).cost).toBe(18_900);
  });
  test('takes off a refund only when it is cash on passing', () => {
    expect(cost('a', { refund: 'cash_on_pass' }).cost).toBe(0);
    expect(cost('a', { refund: 'with_first_payout' }).cost).toBe(10_000);
    expect(cost('a', { refund: 'with_later_payout' }).cost).toBe(10_000);
    expect(cost('a', { refund: 'credit' }).cost).toBe(10_000);
  });
  test('a pay-later plan shows its real cost through the activation fee', () => {
    expect(
      cost('a', { pricingModel: 'pay_later', listPrice: 100, activationFee: 40_000 }).cost,
    ).toBe(40_100);
  });
  test('an activation fee nobody can see makes the cost unknown, never zero', () => {
    expect(cost('a', { activationFee: 'not_published' })).toMatchObject({
      priceToday: 10_000,
      cost: null,
      per1k: null,
    });
  });
  test('counts the months the method says', () => {
    const p = plan('a', { pricingModel: 'monthly' });
    expect(calculatePlanNumbers(p, [], m, DOLLARS, NOW).cost).toBe(10_000);
    expect(calculatePlanNumbers(p, [], { ...m, monthsCounted: 3 }, DOLLARS, NOW).cost).toBe(30_000);
  });
  test('the parts always add up to the total', () => {
    const p = plan('a', { pricingModel: 'monthly', activationFee: 8_900, refund: 'cash_on_pass' });
    const n = calculatePlanNumbers(p, [code('a')], { ...m, monthsCounted: 3 }, DOLLARS, NOW);
    expect(n.parts.reduce((s, x) => s + x.cents, 0)).toBe(n.cost);
  });
  test('other currencies are converted for the order and marked', () => {
    const p = plan('a', {}, { currency: 'EUR' });
    expect(calculatePlanNumbers(p, [], m, { ...DOLLARS, EUR: 1.1 }, NOW)).toMatchObject({
      cost: 10_000,
      costUsd: 11_000,
      converted: true,
      per1k: 5_000,
    });
    // A dollar account with a euro fee: the fee is converted, the max loss is dollars already.
    const mixed = plan('a', {}, { feeCurrency: 'EUR' });
    expect(calculatePlanNumbers(mixed, [], m, { ...DOLLARS, EUR: 1.1 }, NOW)).toMatchObject({
      cost: 10_000,
      costUsd: 11_000,
      converted: true,
      maxLossUsd: 200_000,
      per1k: 5_500,
    });
    expect(calculatePlanNumbers(mixed, [], m, DOLLARS, NOW)).toMatchObject({
      cost: 10_000,
      costUsd: null,
      maxLossUsd: 200_000,
    });
    expect(calculatePlanNumbers(p, [], m, DOLLARS, NOW).costUsd).toBeNull();
  });
});

describe('codes', () => {
  /** A checkout showed this code on this plan: by default the advertised amount, an hour ago. */
  const shown = (
    c: ReturnType<typeof code>,
    p: ReturnType<typeof plan>,
    over: { at?: string; after?: number } = {},
  ) => ({
    ...c,
    proofs: {
      ...c.proofs,
      [p.id]: {
        at: over.at ?? '2026-12-20T11:00:00.000Z',
        after: over.after ?? priceWith(c, 10_000),
      },
    },
  });
  const price = (c: ReturnType<typeof code>, p = plan('a'), over?: Parameters<typeof shown>[2]) =>
    calculatePlanNumbers(p, [shown(c, p, over)], m, DOLLARS, NOW).priceToday;

  test('a code that a checkout showed counts', () => expect(price(code('a'))).toBe(8_000));
  test('a code can take another share off one plan line', () => {
    const mixed = { percentOff: 50, centsOff: null, percentBySlug: { access: 40 } };
    expect([
      priceWith(mixed, 10_000, { slug: 'access', size: 25_000 }),
      priceWith(mixed, 10_000, { slug: 'other', size: 25_000 }),
      priceWith(mixed, 10_000),
    ]).toEqual([6_000, 5_000, 5_000]);
    // And another off one size of a line: the size counts before the line.
    const sized = {
      percentOff: 80,
      centsOff: null,
      percentBySlug: { access: 60, 'access@150000': 50 },
    };
    expect([
      findAdvertisedShare(sized, { slug: 'access', size: 50_000 }),
      findAdvertisedShare(sized, { slug: 'access', size: 150_000 }),
      findAdvertisedShare(sized, { slug: 'other', size: 150_000 }),
    ]).toEqual([60, 50, 80]);
  });
  test('a code that is only advertised never counts', () => {
    const p = plan('a');
    expect(calculatePlanNumbers(p, [code('a')], m, DOLLARS, NOW).priceToday).toBe(10_000);
  });
  test('it counts only on the plan it was shown on', () => {
    const tested = plan('a');
    const other = plan('a');
    const c = shown(code('a'), tested);
    expect(calculatePlanNumbers(tested, [c], m, DOLLARS, NOW).priceToday).toBe(8_000);
    expect(calculatePlanNumbers(other, [c], m, DOLLARS, NOW).priceToday).toBe(10_000);
  });
  test('the checkout’s amount wins over the advertised one, in both directions', () => {
    expect(price(code('a'), plan('a'), { after: 5_000 })).toBe(5_000);
    expect(price(code('a'), plan('a'), { after: 9_220 })).toBe(9_220);
  });
  test('a fixed amount off', () =>
    expect(price(code('a', { percentOff: null, centsOff: 2_550 }))).toBe(7_450));
  test('never below zero', () =>
    expect(price(code('a', { percentOff: null, centsOff: 99_999 }))).toBe(0));
  test('a test older than 14 days no longer counts', () => {
    expect(price(code('a'), plan('a'), { at: '2026-12-07T00:00:00.000Z' })).toBe(8_000);
    expect(price(code('a'), plan('a'), { at: '2026-12-05T00:00:00.000Z' })).toBe(10_000);
  });
  test('a test from before the list price moved no longer counts', () => {
    const p = plan('a');
    p.facts.listPrice = { ...p.facts.listPrice, lastChangedAt: '2026-12-20T11:30:00.000Z' };
    expect(price(code('a'), p)).toBe(10_000);
    expect(price(code('a'), p, { at: '2026-12-20T11:45:00.000Z' })).toBe(8_000);
  });
  test('failed and ended codes do not count', () => {
    expect(price(code('a', { status: 'failed' }))).toBe(10_000);
    expect(price(code('a', { status: 'ended' }))).toBe(10_000);
    expect(price(code('a', { endsAt: '2026-12-19T00:00:00.000Z' }))).toBe(10_000);
  });
  test('only for the plans it covers', () => {
    const c = code('a', { appliesTo: { all: false, planSlugs: [], sizes: [100_000], types: [] } });
    expect(price(c)).toBe(10_000);
    expect(price(c, plan('a', {}, { size: 100_000 }))).toBe(8_000);
  });
  test('another firm’s code does nothing', () => expect(price(code('b'))).toBe(10_000));
  test('the best code wins', () => {
    const p = plan('a');
    const n = calculatePlanNumbers(
      p,
      [shown(code('a'), p), shown(code('a', { id: 'better', code: 'SAVE30', percentOff: 30 }), p)],
      m,
      DOLLARS,
      NOW,
    );
    expect(n).toMatchObject({ priceToday: 7_000, codeId: 'better' });
  });
  test('a code that pays the site never counts, however much it takes off', () => {
    const p = plan('a');
    const open = shown(code('a', { id: 'open' }), p, { after: 9_000 });
    const ours = { ...shown(code('a', { id: 'ours' }), p, { after: 1_000 }), paysTheSite: true };
    const today = (codes: Parameters<typeof calculatePlanNumbers>[1]) =>
      calculatePlanNumbers(p, codes, m, DOLLARS, NOW);
    expect(today([ours])).toMatchObject({ priceToday: 10_000, codeId: null });
    expect(today([ours, open])).toMatchObject({ priceToday: 9_000, codeId: 'open' });
    expect([isCounted(ours, m, NOW), isCounted(open, m, NOW)]).toEqual([false, true]);
  });
  test('what is advertised is listed beside the price, with what it would make of it', () => {
    const p = plan('a');
    const said = findAdvertisedCodes(
      [
        shown(code('a'), p),
        code('a', { id: 'said', code: 'SAVE30', percentOff: 30 }),
        code('a', { id: 'gone', code: 'OLD', status: 'failed' }),
      ],
      p,
      10_000,
      m,
      NOW,
    );
    expect(said.map((x) => [x.code.code, x.price])).toEqual([['SAVE30', 7_000]]);
  });
});

describe('order', () => {
  const four = firms('ann', 'bob', 'cat', 'dee');

  test('cheapest first', () => {
    const [g] = run(
      [
        plan('ann', { listPrice: 30_000 }),
        plan('bob', { listPrice: 10_000 }),
        plan('cat', { listPrice: 20_000 }),
        plan('dee', { listPrice: 40_000 }),
      ],
      four,
    );
    expect(order(g!)).toEqual([
      [1, 'bob'],
      [2, 'cat'],
      [3, 'ann'],
      [4, 'dee'],
    ]);
  });
  test('the same cost shares a position, and the next one skips', () => {
    const [g] = run(
      [
        plan('ann', { listPrice: 20_000 }),
        plan('bob', { listPrice: 10_000 }),
        plan('cat', { listPrice: 10_000, maxLoss: 300_000 }),
        plan('dee', { listPrice: 40_000 }),
      ],
      four,
    );
    expect(order(g!)).toEqual([
      [1, 'cat'],
      [1, 'bob'],
      [3, 'ann'],
      [4, 'dee'],
    ]);
    expect(g!.rows.map((r) => r.tied)).toEqual([true, true, false, false]);
  });
  test('the input order never matters', () => {
    const plans = [
      plan('ann', { listPrice: 20_000 }),
      plan('bob'),
      plan('cat'),
      plan('dee', { listPrice: 5_000 }),
      plan('ann', { listPrice: 5_000 }),
    ];
    const a = run(plans, four);
    const b = run([...plans].reverse(), [...four].reverse());
    expect(b).toEqual(a);
  });
  test('raising a price never moves a plan up', () => {
    const others = [
      plan('bob', { listPrice: 12_000 }),
      plan('cat', { listPrice: 18_000 }),
      plan('dee', { listPrice: 25_000 }),
    ];
    let last = 0;
    for (let p = 5_000; p <= 30_000; p += 1_000) {
      const [g] = run([plan('ann', { listPrice: p }, { id: 'x' }), ...others], four);
      const pos = g!.rows.find((r) => r.planId === 'x')!.position!;
      expect(pos).toBeGreaterThanOrEqual(last);
      last = pos;
    }
  });
  test('a firm’s name changes nothing except the order inside a tie', () => {
    const mk = (a: string, b: string, c: string, d: string) =>
      run(
        [
          plan(a, { listPrice: 1_000 }),
          plan(b, { listPrice: 2_000 }),
          plan(c, { listPrice: 3_000 }),
          plan(d, { listPrice: 4_000 }),
        ],
        firms(a, b, c, d),
      )[0]!.rows.map((r) => [r.position, r.costUsd]);
    expect(mk('zed', 'yan', 'xia', 'wes')).toEqual(mk('ann', 'bob', 'cat', 'dee'));
  });
  test('groups never mix markets, types or sizes', () => {
    const gs = run(
      [
        plan('ann'),
        plan('ann', {}, { size: 100_000 }),
        plan('ann', {}, { market: 'forex' }),
        plan('ann', {}, { type: '2-step' }),
      ],
      four,
    );
    expect(gs.map((g) => g.key)).toEqual([
      'forex/1-step/50k',
      'futures/1-step/50k',
      'futures/1-step/100k',
      'futures/2-step/50k',
    ]);
  });
});

describe('who gets a position', () => {
  const four = firms('ann', 'bob', 'cat', 'dee', 'eve');
  const rest = () => [plan('bob'), plan('cat'), plan('dee'), plan('eve')];
  const why = (p: ReturnType<typeof plan>, f = four) =>
    run([p, ...rest()], f)[0]!.rows.find((r) => r.planId === p.id)!;

  test('fewer than four firms: a plain list with no positions', () => {
    const [g] = run([plan('ann'), plan('bob'), plan('cat'), plan('cat')], four);
    expect(g).toMatchObject({ thin: true, firms: 3 });
    expect(g!.rows.every((r) => r.position === null)).toBe(true);
  });
  test('a firm with status "not ranked" is listed without a position', () => {
    const f = four.map((x) => (x.slug === 'ann' ? { ...x, status: 'not_ranked' as const } : x));
    expect(why(plan('ann', { listPrice: 1 }), f)).toMatchObject({
      position: null,
      unranked: 'firm_status',
    });
  });
  test('since version 2.2 a product that pays out once and then ends is listed without a position, however cheap it is', () => {
    // A trial for a few dollars with one small reward would otherwise stand first among the accounts a trader keeps.
    const at = (method: typeof METHOD_1, p: ReturnType<typeof plan>) =>
      rankAll({ plans: [p, ...rest()], firms: four, codes: [], method, now: NOW })[0]!.rows.find(
        (r) => r.planId === p.id,
      )!;
    expect(
      at(METHOD_2_2, plan('ann', { listPrice: 1, payoutEvery: 'not_applicable' })),
    ).toMatchObject({ position: null, unranked: 'one_payout' });
    expect(at(METHOD_2_2, plan('ann', { listPrice: 1, payoutEvery: 'none' }))).toMatchObject({
      position: 1,
      unranked: null,
    });
    expect(at(METHOD_2_2, plan('ann', { listPrice: 1, payoutEvery: 14 }))).toMatchObject({
      position: 1,
      unranked: null,
    });
    // An older version still makes its ranking as it did: there the same product keeps its place.
    expect(
      at(METHOD_2_1, plan('ann', { listPrice: 1, payoutEvery: 'not_applicable' })),
    ).toMatchObject({ position: 1, unranked: null });
    expect(
      at(METHOD_1, plan('ann', { listPrice: 1, payoutEvery: 'not_applicable' })),
    ).toMatchObject({ position: 1, unranked: null });
  });
  test('since version 2.3 an account in another currency is ranked by its number only while it is worth about that many dollars', () => {
    const rates = { ...DOLLARS, EUR: 1.07, ZAR: 0.056 };
    const at = (
      method: typeof METHOD_1,
      p: ReturnType<typeof plan>,
      r: Record<string, number> = rates,
    ) =>
      rankAll({
        plans: [p, ...rest()],
        firms: four,
        codes: [],
        method,
        now: NOW,
        rates: r,
      })[0]!.rows.find((x) => x.planId === p.id)!;
    // A euro account of 50,000 is worth 53,500 dollars: it stands with the dollar accounts of 50,000.
    expect(at(METHOD_2_3, plan('ann', { listPrice: 1 }, { currency: 'EUR' }))).toMatchObject({
      position: 1,
      unranked: null,
    });
    // A rand account of 50,000 is worth 2,800 dollars. Ranked by its number it would be the cheapest "50,000" by far.
    expect(at(METHOD_2_3, plan('ann', { listPrice: 1 }, { currency: 'ZAR' }))).toMatchObject({
      position: null,
      unranked: 'other_size',
    });
    expect(at(METHOD_2_3, plan('ann', { listPrice: 1 }, { currency: 'USDT' }))).toMatchObject({
      position: 1,
      unranked: null,
    });
    // Its fee is in dollars and we have no rate for the account's own currency: its size in dollars is not known.
    expect(
      at(
        METHOD_2_3,
        plan(
          'ann',
          { listPrice: 1, maxLoss: 'not_published' },
          { currency: 'ZAR', feeCurrency: 'USD' },
        ),
        { ...DOLLARS },
      ).unranked,
    ).toBe('max_loss_unknown');
    expect(
      at(METHOD_2_3, plan('ann', { listPrice: 1 }, { currency: 'ZAR', feeCurrency: 'USD' }), {
        ...DOLLARS,
      }).unranked,
    ).toBe('no_rate');
    // An older version still makes its ranking as it did: by the number alone.
    expect(at(METHOD_2_2, plan('ann', { listPrice: 1 }, { currency: 'ZAR' }))).toMatchObject({
      position: 1,
      unranked: null,
    });
  });
  test('"caution" keeps its position', () => {
    const f = four.map((x) => (x.slug === 'ann' ? { ...x, status: 'caution' as const } : x));
    expect(why(plan('ann', { listPrice: 1 }), f)).toMatchObject({ position: 1, unranked: null });
  });
  test('missing facts say why', () => {
    expect(why(plan('ann', { listPrice: 'not_published' })).unranked).toBe('price_unknown');
    expect(why(plan('ann', { activationFee: 'not_published' })).unranked).toBe('fee_unknown');
    expect(why(plan('ann', { maxLoss: 'not_published' })).unranked).toBe('max_loss_unknown');
    expect(
      why(
        plan('ann', {
          consistency: 'not_published',
          firstPayout: 'not_published',
          payoutEvery: 'not_published',
          split: 'not_published',
          minDays: 'not_published',
        }),
      ).unranked,
    ).toBe('too_few_facts');
  });
  test('"none" counts as an answer', () => {
    expect(why(plan('ann', { consistency: 'none', minDays: 'none' })).coreKnown).toBe(13);
  });
  test('a plan we cannot read stays for seven days, then leaves', () => {
    expect(why(plan('ann', {}, { staleSince: '2026-12-15T00:00:00.000Z' }))).toMatchObject({
      unranked: null,
      stale: true,
    });
    expect(why(plan('ann', {}, { staleSince: '2026-12-10T00:00:00.000Z' })).unranked).toBe('stale');
  });
  test('plans off sale are left out', () => {
    expect(run([plan('ann', {}, { onSale: false }), ...rest()], four)[0]!.rows).toHaveLength(4);
  });
  test('no rate for a currency: shown, never ranked', () => {
    expect(why(plan('ann', {}, { currency: 'EUR' })).unranked).toBe('no_rate');
  });
  test('T0 is before NOW', () => expect(T0 < NOW).toBe(true));
});
