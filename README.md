# prop-fyi-scoring

The sums behind the rankings on [prop.fyi](https://prop.fyi): what each $1,000 of max loss costs until a prop firm plan is funded, what payout proof and reviews add to it, the score, and the places.

- **Pure sums.** TypeScript, no dependencies, no network, no database. The same input always gives the same ranking.
- **It is what the site runs.** The site is built from this folder, and uses the same functions in the browser when a price moves on an open page.
- **The data is not here.** Prices, rules and codes stand on the site, each with its source and the time it was last checked.

## The sum

Plans are only compared within a group: one market, one type of test and one account size.

```
cost          = price today + fee after passing - money back in cash on passing
tries         = how often the test is bought until it is passed, on even odds
until funded  = price today + price of a further try x (tries - 1) + fee after passing - money back in cash on passing
for $1,000    = until funded / max loss x 1,000
counted cost  = for $1,000 x (1 + payout margin) x (1 + review margin)
score         = 100 x lowest counted cost in the group / this plan's counted cost
```

The lowest counted cost comes first, and every plan has a place of its own. Of two plans that count as the same, the one that costs less comes first. The cost is what a plan is shown with: what you pay if you pass first time. A further try costs the price of today, unless a code that only works for new customers made that price: then it costs the price without that code. Money back in cash on passing is the fee of the try that passes.

A test is a bet: win the profit target before you lose the max loss. On even odds, where a trade is as likely to win a dollar as to lose one, the rules alone say how often it is won. With `t` for the target divided by the max loss:

| How the max loss moves | Tries for one phase | A target as large as the max loss |
|---|---|---|
| Never, or up one time | `1 + t` | 2 |
| Trails live, up to the starting balance | `e^t` while `t` is 1 or less, then `e x t` | 2.72 |
| Trails once a day | halfway between the two | 2.36 |

The tries of several phases are multiplied. A plan without a test takes one. It is arithmetic, not a forecast: nobody outside the firms knows how often a test is really passed.

| What can be checked about the firm's payouts | Added |
|---|---|
| Somebody from outside checked them, or a payout was seen on a public ledger in the last 30 days | 0% |
| The latest payout seen is 31 to 90 days old | 10% |
| Only a figure of the firm's own | 20% |
| No figure | 35% |

Weak reviews add up to 15%: nothing at the top of the scale, all of it at the bottom.

**What the sum does not know:** whether a firm pays the site. There is no setting for a single firm. A discount code counts only when the firm's own checkout has taken it, and a code that pays the site never counts, however much it takes off (`findBestCode` in [src/codes-for-plan.ts](src/codes-for-plan.ts)).

[METHOD.md](METHOD.md) gives the reason for every number, and what was decided against.

## Redo a ranking

For every plan with a place, the site shows its fees, its max loss, the tries its test takes, and what is added for payout proof and for reviews. That is all it takes:

```ts
import { calculateCountedCost, calculateScore } from './src/index.ts';

// Money in cents. `again`: what a further try costs. What is added for payout proof and for
// reviews, in percent.
const plans = [
  { name: 'Plan A', price: 9_900, again: 9_900, after: 0, tries: 2.67, maxLoss: 300_000, payouts: 0, reviews: 2.4 },
  // A code for new customers takes $50 off the first try only.
  { name: 'Plan B', price: 3_000, again: 8_000, after: 0, tries: 4.08, maxLoss: 200_000, payouts: 35, reviews: 11.3 },
  { name: 'Plan C', price: 500, again: 500, after: 44_900, tries: 1.65, maxLoss: 400_000, payouts: 20, reviews: 1.5 },
  { name: 'Plan D', price: 19_900, again: 19_900, after: 0, tries: 2, maxLoss: 500_000, payouts: 0, reviews: 3 },
];

const rows = plans
  .map((plan) => {
    const untilFunded = plan.price + Math.round(plan.again * (plan.tries - 1)) + plan.after;
    const forThousand = Math.round((untilFunded * 100_000) / plan.maxLoss);
    return { ...plan, counted: calculateCountedCost(forThousand, plan) };
  })
  .sort((a, b) => a.counted - b.counted);

for (const [index, { name, counted }] of rows.entries()) {
  console.log(index + 1, name, calculateScore(counted, rows[0]!.counted));
}
```

Save it as `redo.ts` in this folder and run `node redo.ts` (Node 24 or later). It prints:

```
1 Plan D 100
2 Plan A 90.9
3 Plan C 58.9
4 Plan B 39.5
```

`rankAll` in [src/rank.ts](src/rank.ts) does all of it from the full records: the tries from a plan's targets and its max loss, the plans that get no place, and the reason for each.

## The files, in the order to read them

| File | What it does |
|---|---|
| [src/records.ts](src/records.ts) | What the sums have to know about a plan, a code and a firm |
| [src/method.ts](src/method.ts) | Every setting, version by version |
| [src/facts.ts](src/facts.ts) | How a fact becomes a number. An unknown fee is not a fee of zero |
| [src/codes.ts](src/codes.ts), [src/code-proofs.ts](src/code-proofs.ts), [src/codes-for-plan.ts](src/codes-for-plan.ts) | Which discount code makes the price of today |
| [src/tries.ts](src/tries.ts) | How often a test is bought until it is passed, on even odds |
| [src/cost.ts](src/cost.ts) | What a plan costs, part by part, and what the order starts from |
| [src/score.ts](src/score.ts) | The margins, the counted cost, the score and the places |
| [src/unranked.ts](src/unranked.ts) | Why a plan is listed without a place |
| [src/rank.ts](src/rank.ts) | All of it together |
| [src/scenario.ts](src/scenario.ts) | The cost calculator: what a plan costs when you fail or need more months |

## Run the tests

```
npx vitest@5 run
```

## Versions

A version of the method is data, and the old ones stay in [src/method.ts](src/method.ts). So `rankAll` with `METHOD_2_1` makes a ranking as version 2.1 made it. A release here is named after the method, with a third number for changes that move no ranking. [CHANGELOG.md](CHANGELOG.md) lists them.

## Something wrong?

Open an issue. This repository is a copy of a folder of the site, so a fix is made there and shows up here. Pull requests are read, and not merged here.

## Licence

[Apache License 2.0](LICENSE). It covers this code. It does not cover the name prop.fyi.
