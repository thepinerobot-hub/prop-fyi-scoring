# Releases

A release is named after the version of the method, with a third number for changes that move no ranking.

## 3.0.2 (2 January 2027)

Only words have changed: no sum and no ranking moves.

- METHOD.md says what the margins for payout proof and reviews stand for, and holds them against 70 firms that closed or stopped paying between 2024 and 2026. They stay as they were.

## 3.0.1 (2 January 2027)

Only words have changed: no sum and no ranking moves.

- Payouts on a public ledger no longer all come from an outside tracker. Since 1 January 2027 the site counts them there itself when it knows the one account a firm pays from. For a firm that also pays from other wallets it still takes the tracker's figures.
- METHOD.md and the comments in the code say so now. Until now they named the tracker alone.

## 3.0.0 (1 January 2027)

Version 3.0 of the method: the order goes by what each $1,000 of max loss costs until you are funded, on even odds.

- The fee of a test counts once for every try the test takes on even odds: by its profit targets, its max loss, and whether that max loss never moves, trails once a day or trails live (`src/tries.ts`).
- A code that only works for new customers lowers the first try and no further one.
- The fee after passing counts once. Cash that comes back on passing is the fee of the try that passes.
- The fees until funded count for each $1,000 of max loss.
- A test whose target or kind of max loss is not published gets no place, with the reason.
- The cost calculator (`src/scenario.ts`) takes what a further try costs as one amount, `again`, in place of the list price and a mark for a code that works once. It is the same amount the order counts.
- The margins for payout proof and reviews are as in 2.4, and every plan keeps a place of its own. Versions 1.0 to 2.4 stay as they were: an old ranking can still be made again.

METHOD.md has the reason for every setting, and what was decided against.

## 2.4.0 (1 January 2027)

Version 2.4 of the method: every plan has a place of its own. Until now plans whose counted costs were within 2% shared one.

- The order of the plans is the same as in 2.3. Only the numbers are others: 9 and 10, in place of 9 twice.
- `tieWithin` may be null, and is in this version. The older versions keep their 2, so an old ranking can still be made again.

METHOD.md has the reason.

## 2.3.0 (1 January 2027)

The first public release. It holds every version of the method from 1.0 to 2.3, which is the one the site runs on.

A discount code that pays the site is left out of the order. No such code exists today.
