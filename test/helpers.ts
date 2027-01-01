import type { Code, Fact, Plan, PlanFacts, PlanField, PlanValues } from '../src/records.ts';
import type { RankedFirm } from '../src/rank.ts';

export const T0 = '2026-12-01T00:00:00.000Z';
export const NOW = '2026-12-20T12:00:00.000Z';

type Given = { [F in PlanField]?: PlanValues[F] | 'none' | 'not_published' | 'not_applicable' };
const STATES = ['none', 'not_published', 'not_applicable'];
const FIELDS: PlanField[] = [
  'pricingModel',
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

const BASE: Given = {
  pricingModel: 'one_time',
  listPrice: 10_000,
  activationFee: 'none',
  refund: 'none',
  profitTargets: [8],
  maxLoss: 200_000,
  drawdownType: 'static',
  dailyLoss: 100_000,
  minDays: 'none',
  timeLimit: 'none',
  consistency: 'none',
  firstPayout: 14,
  payoutEvery: 14,
  split: 80,
};

export function facts(given: Given = {}): PlanFacts {
  const all = { ...BASE, ...given };
  return Object.fromEntries(
    FIELDS.map((f) => {
      const v = all[f];
      const fact = (state: Fact['state'], value: unknown): Fact => ({
        state,
        value,
        lastChangedAt: null,
      });
      if (v === undefined) return [f, fact('not_published', null)];
      if (typeof v === 'string' && STATES.includes(v)) return [f, fact(v as Fact['state'], null)];
      return [f, fact('known', v)];
    }),
  ) as unknown as PlanFacts;
}

let n = 0;
export function plan(firm: string, given: Given = {}, over: Partial<Plan> = {}): Plan {
  n += 1;
  return {
    id: over.id ?? `${firm}-${n}`,
    firm,
    slug: 'core',
    market: 'futures',
    type: '1-step',
    size: 50_000,
    currency: 'USD',
    onSale: true,
    staleSince: null,
    facts: facts(given),
    ...over,
  };
}

export function code(firm: string, over: Partial<Code> = {}): Code {
  return {
    id: `code-${firm}`,
    firm,
    code: 'SAVE20',
    percentOff: 20,
    centsOff: null,
    appliesTo: { all: true, planSlugs: [], sizes: [], types: [] },
    status: 'works',
    firstSeenAt: T0,
    endsAt: null,
    ...over,
  };
}
export const firms = (...slugs: string[]): RankedFirm[] =>
  slugs.map((s) => ({ slug: s, name: s[0]!.toUpperCase() + s.slice(1), status: 'listed' }));
