import { describe, expect, it } from 'vitest';
import { calculateScenario, type ScenarioPlan } from '../src/scenario.ts';

const base: ScenarioPlan = {
  today: 10_000,
  again: 10_000,
  monthly: false,
  activation: 0,
  reset: null,
  refund: null,
  split: 80,
  maxLoss: 200_000,
};
const once = { months: 1, fails: 0, after: 'buy' as const };

describe('what a plan really costs', () => {
  it('is the price today when you pass first time', () => {
    expect(calculateScenario(base, once)).toMatchObject({
      total: 10_000,
      stopped: 10_000,
      later: 0,
      earnBack: 12_500,
    });
  });
  it('adds a new purchase for every failed try, at the price of a buyer who comes back', () => {
    expect(calculateScenario(base, { ...once, fails: 2 }).total).toBe(30_000);
    // The code of today only works once: $125 for every further try.
    expect(calculateScenario({ ...base, again: 12_500 }, { ...once, fails: 2 }).total).toBe(35_000);
  });
  it('uses the reset fee when you choose it and it exists', () => {
    expect(
      calculateScenario({ ...base, reset: 4_000 }, { ...once, fails: 3, after: 'reset' }).total,
    ).toBe(22_000);
    expect(calculateScenario(base, { ...once, fails: 1, after: 'reset' }).total).toBe(20_000);
  });
  it('counts months only on monthly plans', () => {
    expect(calculateScenario({ ...base, monthly: true }, { ...once, months: 4 }).total).toBe(
      40_000,
    );
    expect(calculateScenario(base, { ...once, months: 4 }).total).toBe(10_000);
  });
  it('adds the activation fee when you pass, not when you stop', () => {
    expect(calculateScenario({ ...base, activation: 9_900 }, once)).toMatchObject({
      total: 19_900,
      stopped: 10_000,
    });
  });
  it('gives back only the price of the test you passed', () => {
    const p = { ...base, refund: 'cash_on_pass' as const, again: 12_500 };
    expect(calculateScenario(p, once).total).toBe(0);
    expect(calculateScenario(p, { ...once, fails: 1 }).total).toBe(10_000);
  });
  it('shows a refund that comes later without taking it off the total', () => {
    expect(calculateScenario({ ...base, refund: 'with_first_payout' }, once)).toMatchObject({
      total: 10_000,
      later: 10_000,
      open: 0,
      earnBack: 0,
    });
    // Back with the fourth payout: shown, but the first payouts still have to earn the price back.
    expect(calculateScenario({ ...base, refund: 'with_later_payout' }, once)).toMatchObject({
      total: 10_000,
      later: 10_000,
      open: 10_000,
      earnBack: 12_500,
    });
  });
  it('says nothing about earning it back when the share is unknown', () => {
    expect(calculateScenario({ ...base, split: null }, once)).toMatchObject({
      earnBack: null,
      ofMaxLoss: null,
    });
  });
});
