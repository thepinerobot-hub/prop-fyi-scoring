# The method, and why each number is what it is

The settings are data: [src/method.ts](src/method.ts). A change is a new version with its date and its reason. The old versions stay, so an old ranking can be made again.

## Version 3.0, 1 January 2027

The order goes by what each $1,000 of max loss costs until you are funded, on even odds. The margins for the firm, and a place of its own for every plan, are version 2.4.

`until funded = price today + price of a further try × (tries − 1) + fee after passing − cash back on passing`

`counted cost = until funded ÷ max loss × 1,000 × (1 + payout margin) × (1 + review margin)`, in whole cents for each $1,000 of max loss. The lowest counted cost comes first, and the score is worked out as before.

**What set it off.** Until this version a plan counted as its fees, as if every test were passed first time and every account of one size gave the same room. The plans of 1 January 2027 at 14:00 UTC showed that neither holds: 2,674 plans of 77 firms, in 73 rankings with places. The figures of this version are of that data.

- Inside one ranking the max loss went from 1% to 12% of the account. A "$100,000 account" can be closed after a loss of $1,000 or of $12,000.
- The cheapest plans were the tight ones. The first place went to a plan with less room than the middle plan of its ranking in 35 of the 73 rankings, and to one with more room in 16.
- Firms sell one plan in many forms, and the form with the hardest rules costs the least. In an order by fees alone that form stands first every time.

| Setting | Value | Why |
|---|---|---|
| Tries | On even odds | See "Why even odds" |
| A max loss that never moves, or moves up one time | `1 + target ÷ max loss` tries for each phase | On even odds the account reaches the target before the max loss in `max loss ÷ (max loss + target)` of all tries. A target as large as the max loss: one time in two |
| A max loss that trails live | `e^(target ÷ max loss)` tries while the target is the smaller one, `e × target ÷ max loss` above that | The room does not grow while the account wins, so the same bet is won less often: one time in 2.72 for a target as large as the max loss. Above that the limit has reached the starting balance and stays there |
| A max loss that trails once a day | Halfway between the two | It is harder than a fixed one and easier than a live one. How much depends on how large a trader's days are, so the sum takes the middle. Firms price it there too, see below |
| Several phases | The tries of each, multiplied | Every phase has to be won |
| A plan without a test | 1 try | An instant account is funded at once |
| What a try costs | The price of today. After the first try: the price without a code that only works for new customers | Whoever buys a second time is no new customer. The fee after passing counts once. Cash that comes back on passing is the fee of the try that passes. On 1 January 2027 no plan on sale gave cash back on passing |
| What the fees are counted for | Each $1,000 of max loss | See "Why the max loss" |

### Why even odds

A test is a bet: win the target before you lose the max loss. How often it is won depends on who trades, and nobody outside the firms knows that. The sum before this version took one trader all the same: the one who passes first time, whatever the rules. Even odds is the one case that takes no number about the trader. A trade is as likely to win a dollar as to lose one, and the answer follows from the rules alone.

- **It is arithmetic, not a forecast.** Without an edge no way of sizing trades wins a test more often than this. The figures firms publish themselves are mostly lower.
- **It counts the rules that change the odds for every trader:** the target, the max loss, and whether the max loss trails. A harder test never counts as less.
- **It counts who carries the risk.** A plan that is mostly paid after passing costs little at every failed try. Under the old sum its whole fee counted, as if nobody ever failed.
- **It decides a lot, so it is said here.** Without the tries the first place is another one in 21% of the rankings. With every test counted as somewhat easier or harder than even odds, the tries to the power 0.75 or 1.25, it is another one in 7% and in 3%.

### Why the max loss

The size in a plan's name is not what a trader gets. The max loss is: the most the account can lose before it is closed. An instant account has no test at all, so its price buys nothing else. A ranking is still one market, one kind of test and one size, and inside it every plan is counted for the same amount of room.

### What the firms' own prices say

A firm that sells one plan in two forms prices the difference itself. Such pairs were measured on the plans of 1 January 2027: two plans of one firm, one market, one kind of test and one size that differ in a single rule. Each firm counts once.

| The same plan, with | Costs | Pairs |
|---|---|---|
| A max loss that never moves, in place of one that trails | 35% more | 79 at 3 firms |
| A max loss that trails once a day, in place of live | 23% more | 71 at 7 firms |
| Twice the max loss | 80% more | 106 at 8 firms |
| A lower profit target | 20% more | 56 at 5 firms |
| No consistency rule, or a looser one | 15% more | 398 at 11 firms |
| No daily loss limit | 24% more | 216 at 14 firms |

- **The sum agrees where it speaks.** For the usual futures test, a target one and a half times the max loss, it gives 2.5 tries with a fixed max loss, 3.29 with one that trails once a day and 4.08 with one that trails live: 32% and 24% apart, where firms charge 35% and 23%.
- **Firms charge for room nearly in step with it.** The sum counts room in step, and the better odds that come with more room on top. So a plan with more room at the same price for each $1,000 counts as the better one.
- **No setting was taken from these prices.** They were looked at after the sum was written down, and they are no part of it.

### What was decided against

- **The firms' price gaps as margins.** They move with every price list, only somebody who holds all plans can redo them, and a plan's counted cost would depend on what other firms charge.
- **A consistency rule and a daily loss limit.** Neither changes the odds for a trader who keeps every day small, so the arithmetic has nothing to say, and what they cost depends on how somebody trades. Firms do sell them cheaper. A plan can look like a bargain because of them, so the site shows both on every plan and filters on them.
- **The share of the profit.** It changes what is earned after funding, not what getting funded costs.
- **What happens after funding:** how the max loss moves on the funded account, and the rules for payouts. An instant account is counted by its price and its max loss alone, also when that max loss trails.
- **Pass rates that firms publish.** Few firms publish one, and each counts it another way: by test, by trader, by month.
- **A reset that costs less than the plan.** Every further try counts the price of the plan. Three plans in ten do not say what a reset costs.
- **Where a trailing max loss stops.** It counts as stopping at the starting balance, which nearly all do. One that never stops is harder than the sum says.

### What it rests on

- **The max loss is the test's.** Where the funded account has another one, the firm's note on the site says so.
- **A profit target is a percent of the size the plan is sold as.** A test that runs on a smaller balance has to be recorded on that footing too, target and max loss alike. Otherwise it counts too many tries.
- **A test whose target or kind of max loss the firm does not publish gets no place,** with the reason. No plan was in that position on 1 January 2027.
- **Old rankings:** versions 1.0 to 2.4 count every test once and the fees as they are (`tries` is null, `perMaxLoss` is false).

### What it moved

On the plans of 1 January 2027, against version 2.4: another first place in 47% of the 73 rankings, and another top three in 79%. Each half decides about as much. Without the tries the first place is another one in 21% of the rankings and the top three in 42%. Without the max loss it is 23% and 48%. By 18:45 UTC the same day ten more firms had come in (87 firms, 3,011 plans, 74 rankings): 51% and 81%, and the same plans had a place under both versions.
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
| Margin: seen lately | 0% | Payouts stand on a public ledger, the latest in the last 30 days. The other margins are measured from it |
| Margin: seen earlier | 10% | The same, but the latest payout is 31 to 90 days old. Either the firm pays another way now, or it pays less |
| Margin: own figure | 20% | The firm says what it paid, and nobody outside checked. It is a claim, but a firm that publishes a figure can be held to it |
| Margin: none | 35% | The largest margin, and still a margin: no figure is no proof that a firm does not pay, so such a plan is never taken out of a ranking. It is not left without a margin either, which would reward saying nothing |
| "Lately" | 30 days | The window an outside tracker uses for recent payouts |
| The ledger no longer counts | after 90 days | A quarter without a payout seen. The firm's own figure, or nothing, is then what is left |
| Review start | 3.5 stars, weighing as much as 100 reviews | The review site's own start value. 100 reviews, so a handful of them cannot carry a firm |
| Review scale | 3 stars = 0 points, 5 stars = 100 | Nearly every firm sits between 4.2 and 4.8. The scale is fixed and not stretched to the firms on the site, so a firm's points do not move when another firm's do |
| Shared place | counted costs within 2% | See "Places" |
| Score | Against the lowest counted cost of the ranking | It reads directly: 80 means that the first plan counts as a fifth less. There is no cap at either end, so two plans only get the same score when they count as the same |

Three things hold by the way the sum is built, and tests keep them ([test/score.test.ts](test/score.test.ts), [test/tries.test.ts](test/tries.test.ts)):

- A plan's counted cost moves only when its own price, its own rules or its own firm's proof move. Another firm's price can move a plan's place and its score, never what it counts as.
- A higher price never moves a plan up, and less proof never moves a firm's plans up. Since version 3 the same holds for less room, a higher target and a max loss that trails more.
- The order does not depend on the order the plans come in.

### Where the margins come from

The trade between cost and payout proof was fixed before any ranking was looked at, as weights: 70 for the price and 30 for payout proof, with 50 price points for each halving of the cost, and 80, 60, 50 and 30 proof points for four kinds of proof. Worked out, that made proof seen lately worth a 12.6% higher cost than proof seen earlier, 19.5% higher than a firm's own figure, and 34.6% higher than no figure. The margins are those three numbers, rounded to 10, 20 and 35.

**Held against what happened to firms, on 2 January 2027.** The margins are a judgement. They were looked at again with 70 firms that closed or stopped paying between 2024 and 2026, and with what the public could see of each before. They stay as they were.

- **What a margin stands for.** What is at stake at a firm is the payout, and that is a lot more than the fee. On even odds an account with a max loss that never moves pays out as much as that max loss before it ends, and one that trails pays out less. At the first places of that day that was $800 for each $1,000 of max loss in the middle case, after the split, and the fees for it were $117. So 20% stands for as much money as four more unpaid payouts in a hundred would cost, 35% for seven, 15% for three and 10% for two.
- **What the failures say.** Of the firms with a payout on a ledger in the last 30 days 11 in a hundred were gone about a year later, and of those with none there between 10 and 22. About half of the failures cost traders their money. So the failures alone stand for up to six more unpaid payouts in a hundred at a firm without proof.
- **What they cannot say.** Payouts that a firm refuses are in none of these numbers, because nobody counts them. That is the reason not to go lower.
- **A figure of its own or none:** the cases are too few to tell the two apart. The step stays, because without it a firm could say nothing and lose nothing.
- **Reviews hardly warned.** The middle score shortly before the end was 4.2, as at living firms. So they have the smallest say. A score that was taken down was no sign of a failure. It counts as the worst one all the same, or a firm with weak reviews would gain by losing its score.
- **The ledger shows that a firm pays, and not that it lasts.** Of nine failures with a known account eight had paid in their last week. So 0% is where the other margins are measured from, and no seal.

The first form turned the cost into points from 0 to 100 around the usual cost of a group, and capped them. On real plans that put plans of very different cost at the cap, and they all shared first place. It was replaced the same day by the form above, before anything was public. The trade between cost and proof stayed as it was, and no margin was chosen by looking at which firm it moves.

### What was decided against

- **The amount a firm paid.** It measures size and age. A firm that is one year old and pays every week would stand behind one that is ten years old and has stopped.
- **Leaving a missing part out.** It rewards a firm for showing nothing.
- **Points around the usual cost of a group.** Any scale with two ends throws away differences beyond them, and a middle that is worked out from the group makes one firm's score depend on another firm's price.
- **Stretching review scores to the range of today.** It turns 4.2, 4.3 and 4.8 into 0, 17 and 100.
- **A label such as "top pick".** A label reads as a fact about a firm. A counted cost reads as what it is: a sum anyone can redo.
- **Warnings of regulators.** They never count in the order.

## Payout proof

- **Seen on a public ledger:** the site counts the payouts there itself when it knows the one account a firm pays from. For a firm that also pays from other wallets it takes the figures of an outside tracker. A firm that only pays by bank or card leaves no trace there. For such a firm "own figure" is the most it can reach until somebody from outside has checked its payouts.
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

What the settings do under version 3.0, tried on the real plans of 1 January 2027 in 73 rankings:

- Between two neighbours in a ranking the counted cost differs by 2.4% in the middle case. Nearly half of all pairs are within 2%, and 3% count as exactly the same.
- A max loss that trails once a day counted as a fixed one gives another first place in 7% of the rankings, and counted as a live one in none.
- Moving the margin for a firm's own figure anywhere between 10% and 30% gives another first place in at most 8%, and the margin for no figure between 25% and 45% in at most 1%.
- Halving every payout margin, or making each half as large again, gives another first place in 1% and in 10%.
- Without reviews the first place is another one in 5% of the rankings and the top three in 15%.
- A fee that comes back with the first payout, counted as a refund, gives another first place in 10%. Under version 2.1 it was 53%: a refund comes once, and the test is paid for at every try.

What they did under version 2.1, tried on the real plans of 28 December 2026 in 45 rankings:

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
