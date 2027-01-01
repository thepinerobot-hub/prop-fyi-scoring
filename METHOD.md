# The method, and why each number is what it is

The settings are data: [src/method.ts](src/method.ts). A change is a new version with its date and its reason. The old versions stay, so an old ranking can be made again.

## Version 2.4, 1 January 2027

Every plan has a place of its own. Everything else is version 2.3, and the order of the plans is the same.

| Setting | Value | Why |
|---|---|---|
| Shared place | none | Two plans with the same number look like a mistake, and so does the number that is missing after them: 9, 9, 11. Somebody who looks for the tenth plan finds none |

- **Two plans that count as the same:** the one that costs less comes first, then the one with the lower cost for each $1,000 of max loss, then the firm's name from A to Z. It was the order inside a shared place before.
- **A small gap is still a small gap.** Two plans that are 1% apart can change places with any small change of a price. That was the reason to let them share one. The score says it now: both of them show nearly the same.
- **Old rankings:** in versions 2.0 to 2.3 plans still share places.

## Version 2.3, 29 December 2026

An account in another currency is ranked by its number only while it is worth about that many dollars. Everything else is version 2.2.

| Setting | Value | Why |
|---|---|---|
| How far an account in another currency may be from the size of its group | 25% of that size, at the day's rate | A group is named by a number of dollars. A euro account of 100,000 is worth about 107,000 dollars and belongs with the dollar accounts of 100,000. An account of 100,000 rand is worth about 5,600 dollars and does not |

- **Why 25%:** a choice, not a measurement. It keeps the euro accounts where they were: the euro would have to rise above $1.25 or fall below $0.75 to move them.
- **What it does not do:** it does not move the account to the group of what it is worth. It stays listed under its own number, without a place and with the reason.
- **No rate for the account's currency:** then its size in dollars is not known, and it has no place either.

## Version 2.2, 28 December 2026

A product that pays out once and then ends gets no place. Everything else is version 2.1.

- **Why:** a trial for a few dollars with one small reward, or a challenge for one fixed prize, is not an account a trader keeps. Its price says nothing about what such an account costs, and in an order that starts from the cost it wins every time.
- **How such a plan is known:** the days between payouts "do not apply" to it, because there is no second payout.
- **What it does not do:** the plan stays listed with its price and its rules, and with the reason it has no place.

## Version 2.1, 28 December 2026

Review scores count. Everything else is version 2.0.

| Setting | Value | Why |
|---|---|---|
| Review margin | up to 15% | Nothing at 100 review points, all of it at 0. See "Reviews" |
| A score no longer counts | 30 days after it was last read | A score nobody can read any more must not go on deciding places. The firm then stands where a firm without reviews stands |

**A fee that comes back with the first payout does not lower the cost.** The cost answers one question: what do you pay to get funded if you pass first time? Money that comes back with a payout needs two more things to happen: the trader has to earn a payout, and the firm has to pay it. Counting it would turn the cost of many plans into zero, and a firm could move up by raising a fee and promising it back. Of all settings this one decides the order most, so it is said here.

## Version 2.0, 28 December 2026

Since this version payouts count in the order.

`counted cost = cost × (1 + payout margin) × (1 + review margin)`, in whole cents. The lowest counted cost comes first.

`score = 100 × lowest counted cost in the ranking ÷ this plan's counted cost`, to one decimal. The first plan has 100, and a plan that counts as twice as much has 50.

| Setting | Value | Why |
|---|---|---|
| What orders a ranking | Counted cost, lowest first | The cost is the one thing that can be read exactly, for every plan, so it stays the base. What is known about the firm is put on top of it in the same unit, money, so anyone can redo the sum on a napkin |
| A margin in percent | The same for every plan of a firm | The same proof is worth the same share of the price everywhere, on a $40 plan and on a $900 plan |
| Margin: audited | 0% | Somebody from outside checked how the firm pays, whatever way it pays |
| Margin: seen lately | 0% | An outside tracker saw payouts on a public ledger in the last 30 days. The other margins are measured from it |
| Margin: seen earlier | 10% | The same, but the latest payout is 31 to 90 days old. Either the firm pays another way now, or it pays less |
| Margin: own figure | 20% | The firm says what it paid, and nobody outside checked. It is a claim, but a firm that publishes a figure can be held to it |
| Margin: none | 35% | The largest margin, and still a margin: no figure is no proof that a firm does not pay, so such a plan is never taken out of a ranking. It is not left without a margin either, which would reward saying nothing |
| "Lately" | 30 days | The tracker's own window for recent payouts |
| The tracker no longer counts | after 90 days | A quarter without a payout seen. The firm's own figure, or nothing, is then what is left |
| Review start | 3.5 stars, weighing as much as 100 reviews | The review site's own start value. 100 reviews, so a handful of them cannot carry a firm |
| Review scale | 3 stars = 0 points, 5 stars = 100 | Nearly every firm sits between 4.2 and 4.8. The scale is fixed and not stretched to the firms on the site, so a firm's points do not move when another firm's do |
| Shared place | counted costs within 2% | See "Places" |
| Score | Against the lowest counted cost of the ranking | It reads directly: 80 means that the first plan counts as a fifth less. There is no cap at either end, so two plans only get the same score when they count as the same |

Three things hold by the way the sum is built, and tests keep them ([test/score.test.ts](test/score.test.ts)):

- A plan's counted cost moves only when its own price or its own firm's proof moves. Another firm's price can move a plan's place and its score, never what it counts as.
- A higher price never moves a plan up, and less proof never moves a firm's plans up.
- The order does not depend on the order the plans come in.

### Where the margins come from

The trade between cost and payout proof was fixed before any ranking was looked at, as weights: 70 for the price and 30 for payout proof, with 50 price points for each halving of the cost, and 80, 60, 50 and 30 proof points for four kinds of proof. Worked out, that made proof seen lately worth a 12.6% higher cost than proof seen earlier, 19.5% higher than a firm's own figure, and 34.6% higher than no figure. The margins are those three numbers, rounded to 10, 20 and 35.

The first form turned the cost into points from 0 to 100 around the usual cost of a group, and capped them. On real plans that put plans of very different cost at the cap, and they all shared first place. It was replaced the same day by the form above, before anything was public. The trade between cost and proof stayed as it was, and no margin was chosen by looking at which firm it moves.

### What was decided against

- **The amount a firm paid.** It measures size and age. A firm that is one year old and pays every week would stand behind one that is ten years old and has stopped.
- **Leaving a missing part out.** It rewards a firm for showing nothing.
- **Points around the usual cost of a group.** Any scale with two ends throws away differences beyond them, and a middle that is worked out from the group makes one firm's score depend on another firm's price.
- **Stretching review scores to the range of today.** It turns 4.2, 4.3 and 4.8 into 0, 17 and 100.
- **A label such as "top pick".** A label reads as a fact about a firm. A counted cost reads as what it is: a sum anyone can redo.
- **Warnings of regulators.** They never count in the order.

## Payout proof

- **Seen by a tracker:** an outside tracker follows the wallets some firms pay from, on a public ledger. A firm that only pays by bank or card leaves no trace there. For such a firm "own figure" is the most it can reach until somebody from outside has checked its payouts.
- **A firm's own figure** is an amount paid, a number of payouts or of traders paid, or the share of accounts that got a payout. A promise about speed is not a figure.
- **A margin is not a verdict.** It says what can be checked from outside, not whether a firm pays.

## Reviews

- **Points.** A firm's average is pulled towards 3.5 stars with the weight of 100 reviews. Then 3 stars or fewer are 0 points, and 5 stars are 100. A score the review site has taken down is 0 points. A firm without a score stands at the start: 25 points, which adds 11.3%.
- **Why 15%.** Reviews are the part a firm can move most easily itself, so they get less than half of the largest payout margin. Between 4.2 and 4.8 stars that is a difference of about 5% in what a plan counts as.

## Discount codes

- **A code counts only when the firm's own checkout has taken it**, for that plan, in the last 14 days and since the list price last moved. What a checkout showed wins over what is advertised, in both directions.
- **A code that pays the site never counts.** None exists today. The rule is here so that no deal with a firm can ever move one of its plans.

## Who gets a place

- **Nine of 13 core facts** have to be answered, and the price, the activation fee and the max loss among them. "There is none" is an answer.
- **Four firms** have to be in a group. With fewer it is a plain list in order of cost.
- **A plan whose page cannot be read** keeps its place for seven days and then loses it.
- Every plan without a place is listed all the same, with the reason ([src/unranked.ts](src/unranked.ts)).

## Places

Since version 2.4 every plan has a place of its own. In versions 2.0 to 2.3 plans whose counted costs were within 2% of the first of their run shared its place. The run was measured from its first plan, so a chain of small gaps could not carry a place far.

What the settings do, tried on the real plans of 28 December 2026 in 45 rankings:

- Between two neighbours in a ranking the counted cost differs by 3.9% in the middle case. One pair in three is within 2%, and one in ten counts as exactly the same.
- Moving the margin for a firm's own figure to 15%, 25% or 30% gives another first place in at most 4% of the rankings, and to 10% in 9%.
- Moving the margin for no figure anywhere between 25% and 45% gives another first place in at most 2%.
- Halving every payout margin, or making each half as large again, gives another first place in at most 9% of the rankings.
- The review margin matters more: without reviews the top three are another set in 20% of the rankings.
- With no band for a shared place, or with 1%, the top three are another set in 9% of the rankings, with 3% in 2%, and with 5% in 13%.

What does decide the order, by the same test:

- **Whether a fee that comes back with the first payout counts as a refund:** another first place in 53% of the rankings. It does not count, for the reason under version 2.1.
- **Counted cost or cost alone:** another first place in 22% of the rankings.
- **The number of core facts a plan needs:** nothing moves between 8 and 11.

## Version 1.0, 27 December 2026

The cost alone, lowest first. Plans with the same cost shared a place. It is still what a plain list shows.
