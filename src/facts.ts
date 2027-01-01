/**
 * How the sums read a fact about a plan.
 *
 * A fact is never a bare value. It has a state: the value is known, the firm has no such fee or
 * rule, the firm does not say, the question makes no sense for this plan, or nobody has looked yet.
 * The functions here turn that into the plain answers the sums need, and say when there is none.
 */
import type { Fact, PlanFacts, PlanField, PlanValues } from './records.ts';
import { CORE_FIELDS } from './records.ts';

/** The value of a fact when it is known, and undefined in every other state. */
export function knownValue<Field extends PlanField>(
  facts: PlanFacts,
  field: Field,
): PlanValues[Field] | undefined {
  const fact = facts[field];
  if (fact.state !== 'known') return undefined;
  return fact.value as PlanValues[Field];
}

/** What a firm charges: the fee when it is known, 0 when there is none, undefined when unknown. */
export function chargedAmount(fee: Fact<number>): number | undefined {
  if (fee.state === 'known') return fee.value ?? undefined;
  if (fee.state === 'none' || fee.state === 'not_applicable') return 0;
  return undefined;
}

/** A fact is answered when we can say something definite, including "there is none". */
export function isAnswered(fact: Fact): boolean {
  return fact.state !== 'not_published' && fact.state !== 'not_checked';
}

/** How many of a plan's 13 core facts are answered. A plan needs enough of them to be ranked. */
export function countAnsweredCoreFacts(facts: PlanFacts): number {
  return CORE_FIELDS.filter((field) => isAnswered(facts[field])).length;
}
