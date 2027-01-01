/**
 * The cost calculator: what a plan really costs when it does not go to plan. More months, failed
 * tries, fees after passing.
 *
 * The ranking counts the cost of passing first time (`cost.ts`). Here a visitor picks how it goes
 * for them, and the sum follows. Runs in the browser. All amounts are cents, in the currency of the
 * plan's fees.
 */

/** What the calculator needs to know about a plan. */
export interface ScenarioPlan {
  /** Price today, with a code that counts. Cents. */
  today: number;
  /** Price without the code. */
  list: number;
  /** The code only works for a first purchase, so buying again costs the list price. */
  codeOnce: boolean;
  /** The price is paid every month until you pass. */
  monthly: boolean;
  /** Null when the firm does not publish it. */
  activation: number | null;
  /** Null when there are no resets, or the fee is not published. */
  reset: number | null;
  /** How the price comes back, if it does. */
  refund: 'cash_on_pass' | 'with_first_payout' | 'with_later_payout' | 'credit' | null;
  /** Your share of the profit, in percent. */
  split: number | null;
  /** The most you may lose on the account. */
  maxLoss: number | null;
}

/** What the visitor picked. */
export interface Choice {
  /** Months paid for until you pass. Only counts on monthly plans. */
  months: number;
  /** Failed tries before the one that passes. */
  fails: number;
  /** What you do after a failed try: buy the plan again, or pay for a reset. */
  after: 'buy' | 'reset';
}

/** One line of the bill: so many times an amount. */
export interface Line {
  label: 'first' | 'months' | 'again' | 'resets' | 'activation' | 'refund';
  times: number;
  each: number;
  cents: number;
}

/** What it comes to. */
export interface ScenarioOutcome {
  lines: Line[];
  /** What you have paid on the day you are funded. */
  total: number;
  /** What you have paid if you stop without passing. */
  stopped: number;
  /** Money that only comes back with a payout. Shown, never taken off. */
  later: number;
  /**
   * What your share of the profit still has to earn back. Money that comes with the first payout is
   * already in that payout; money that comes with a later one is not.
   */
  open: number;
  /** Profit you must make after passing to have your money back. */
  earnBack: number | null;
  /** That profit as a part of the max loss, in percent. */
  ofMaxLoss: number | null;
}

/** Works out what a plan costs the way the visitor says it goes. */
export function calculateScenario(plan: ScenarioPlan, choice: Choice): ScenarioOutcome {
  // The visitor types these numbers, so they are made whole and kept in range.
  const months = plan.monthly ? Math.max(1, Math.trunc(choice.months)) : 1;
  const fails = Math.max(0, Math.trunc(choice.fails));
  // Without a published reset fee the only way on is to buy again.
  const usesResets = choice.after === 'reset' && plan.reset !== null;
  const nextTryPrice = usesResets ? plan.reset! : priceToBuyAgain(plan);

  const testLines = withoutEmptyLines([
    newLine('first', 1, plan.today),
    newLine('months', months - 1, plan.today),
    newLine(usesResets ? 'resets' : 'again', fails, nextTryPrice),
  ]);
  const stopped = sumOf(testLines);

  // Firms give back the price of the test you passed, not of the ones before it.
  const hasBoughtAgain = fails > 0 && !usesResets;
  const passedTestPrice = hasBoughtAgain ? nextTryPrice : plan.today * months;
  const cashBack = plan.refund === 'cash_on_pass' ? passedTestPrice : 0;
  const passLines = withoutEmptyLines([
    newLine('activation', 1, plan.activation ?? 0),
    newLine('refund', 1, -cashBack),
  ]);
  const total = stopped + sumOf(passLines);

  const comesWithFirstPayout = plan.refund === 'with_first_payout';
  const comesWithAPayout = comesWithFirstPayout || plan.refund === 'with_later_payout';
  const later = comesWithAPayout ? passedTestPrice : 0;
  const open = comesWithFirstPayout ? Math.max(0, total - later) : total;
  const earnBack = plan.split ? Math.round(open / (plan.split / 100)) : null;
  return {
    lines: [...testLines, ...passLines],
    total,
    stopped,
    later,
    open,
    earnBack,
    ofMaxLoss: earnBack !== null && plan.maxLoss ? (earnBack / plan.maxLoss) * 100 : null,
  };
}

/** What the plan costs the second time: the list price when the code only works once. */
function priceToBuyAgain(plan: ScenarioPlan): number {
  return plan.codeOnce ? plan.list : plan.today;
}

/** A line of the bill, with its sum worked out. */
function newLine(label: Line['label'], times: number, each: number): Line {
  return { label, times, each, cents: times * each };
}

/** The lines that say something: what happens zero times, or costs nothing, is not on the bill. */
function withoutEmptyLines(lines: readonly Line[]): Line[] {
  return lines.filter((line) => line.times !== 0 && line.each !== 0);
}

/** What some lines of the bill come to together. */
function sumOf(lines: readonly Line[]): number {
  return lines.reduce((sum, line) => sum + line.cents, 0);
}
