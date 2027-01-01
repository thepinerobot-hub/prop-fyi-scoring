# prop-fyi-scoring

The sums behind the rankings on [prop.fyi](https://prop.fyi): what a prop firm plan costs to pass, what payout proof and reviews add to it, the score, and the places.

- **Pure sums.** TypeScript, no dependencies, no network, no database. The same input always gives the same ranking.
- **It is what the site runs.** The site is built from this folder, and uses the same functions in the browser when a price moves on an open page.
- **The data is not here.** Prices, rules and codes stand on the site, each with its source and the time it was last checked.

## The sum

Plans are only compared within a group: one market, one type of test and one account size.

```
cost          = price today + activation fee - money back in cash on passing
counted cost  = cost x (1 + payout margin) x (1 + review margin)
score         = 100 x lowest counted cost in the group / this plan's counted cost
```

The lowest counted cost comes first. Counted costs within 2% of each other share a place.

| What can be checked about the firm's payouts | Added to the cost |
|---|---|
| Somebody from outside checked them, or a payout was seen on a public ledger in the last 30 days | 0% |
| The latest payout seen is 31 to 90 days old | 10% |
| Only a figure of the firm's own | 20% |
| No figure | 35% |

Weak reviews add up to 15%: nothing at the top of the scale, all of it at the bottom.

**What the sum does not know:** whether a firm pays the site. There is no setting for a single firm. A discount code counts only when the firm's own checkout has taken it, and a code that pays the site never counts, however much it takes off (`findBestCode` in [src/codes-for-plan.ts](src/codes-for-plan.ts)).

[METHOD.md](METHOD.md) gives the reason for every number, and what was decided against.

## Redo a ranking

For every plan with a place, the site shows what it costs, and what is added for payout proof and for reviews. That is all it takes:

```ts
import { assignPlaces, calculateCountedCost, calculateScore, METHOD } from './src/index.ts';

// The cost in cents. What is added for payout proof and for reviews, in percent.
const plans = [
  { name: 'Plan A', cost: 9_900, payouts: 0, reviews: 2.4 },
  { name: 'Plan B', cost: 8_000, payouts: 35, reviews: 11.3 },
  { name: 'Plan C', cost: 14_900, payouts: 20, reviews: 1.5 },
  { name: 'Plan D', cost: 10_000, payouts: 0, reviews: 3 },
];

const rows = plans
  .map((plan) => ({ ...plan, counted: calculateCountedCost(plan.cost, plan) }))
  .sort((a, b) => a.counted - b.counted);
const places = assignPlaces(rows.map((row) => row.counted), METHOD.score!.tieWithin);

for (const [index, { name, counted }] of rows.entries()) {
  console.log(places[index]!.position, name, calculateScore(counted, rows[0]!.counted));
}
```

Save it as `redo.ts` in this folder and run `node redo.ts` (Node 24 or later). It prints:

```
1 Plan A 100
1 Plan D 98.4
3 Plan B 84.3
4 Plan C 55.9
```

`rankAll` in [src/rank.ts](src/rank.ts) does all of it from the full records, with the plans that get no place and the reason for each.

## The files, in the order to read them

| File | What it does |
|---|---|
| [src/records.ts](src/records.ts) | What the sums have to know about a plan, a code and a firm |
| [src/method.ts](src/method.ts) | Every setting, version by version |
| [src/facts.ts](src/facts.ts) | How a fact becomes a number. An unknown fee is not a fee of zero |
| [src/codes.ts](src/codes.ts), [src/code-proofs.ts](src/code-proofs.ts), [src/codes-for-plan.ts](src/codes-for-plan.ts) | Which discount code makes the price of today |
| [src/cost.ts](src/cost.ts) | What a plan costs, part by part |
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
