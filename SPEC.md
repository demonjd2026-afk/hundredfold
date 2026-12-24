# Hundredfold

> This code compiles, passes lint, and charges your customer 100 times too much.

Hundredfold finds unit bugs in JavaScript and TypeScript: rupees treated as paise,
seconds treated as milliseconds. It reads code and never runs it.

## Scope of version 1

- One JS/TS file at a time in the web app; a folder of files in the CLI, each checked separately.
- Money: INR (rupee, paise), USD (dollar, cent). Time: millisecond, second, minute.
- No AI API keys, no server, no payment keys. Code never leaves the browser.

Out of scope: other currencies, tracking units across files, Python, SQL, editor plugins.

## Units

Each unit has a dimension and an exact size, stored as a BigInt rational. No floats.

| Dimension | Unit | Size |
|---|---|---|
| INR | paise | 1 |
| INR | rupee | 100 |
| USD | cent | 1 |
| USD | dollar | 100 |
| time | millisecond | 1 |
| time | second | 1000 |
| time | minute | 60000 |

INR and USD are different dimensions and never convert into each other.

## Inference rules

1. Assignment, `+`, `-`, comparison, object properties, returns and calls to functions
   in the same file need the same unit on both sides.
2. `x * k` for literal k in {60, 100, 1000, 60000} MAY be a conversion:
   `size(result) = size(x) / k`. Division is the reverse.
3. Other literals and plain counts keep the unit: `pricePaise * quantity` is paise.
4. Percentages are not conversions: `total * 18 / 100`, `total * rate / 100`,
   `total * (100 - discount) / 100` and `total * 0.18` all keep the unit of `total`.
5. `Math.round/floor/ceil/abs/min/max`, `Number`, `parseInt` and `parseFloat` keep the unit.
6. An expression made only of literals (`24 * 60 * 60 * 1000`) has no unit
   and never causes a conflict.
7. If a rule cannot decide, the result is "unknown". Never guess.

8. Names state a unit only at a word boundary: `timeoutMs`, `timeout_ms` and `TIMEOUT_MS`
   do; `items`, `params`, `admins` and `recents` do not.
9. Follow variables, object members, destructuring, conditionals, and the arguments and
   returns of functions in the same file. Respect lexical scope: the same name in two
   functions is two variables.
10. A variable that is reassigned and has no unit in its name is "unknown".
11. Decimal literals are exact: `0.18` is 18/100. Multiplying by a decimal or a count
    keeps the unit and is never an error by itself.
12. Dividing two values of the same dimension gives a plain ratio with no unit.
13. A bare literal passed to a known API is accepted silently.

## Known facts

- Razorpay `orders.create({ amount })` is paise. The client is recognised by a name containing
  `razorpay` or `rzp`, or by `new Razorpay(...)`. Other `orders.create` calls are ignored.
- Stripe `amount` and `unit_amount`, at any depth, are minor units of the `currency` beside them.
  An unsupported or missing currency gives "unknown".
- `Date.now()`, `getTime()` and the `setTimeout`/`setInterval` delay are milliseconds.
- `exp` and `iat` in the first argument of `jwt.sign` are seconds.
- Names that state their unit: `totalPaise`, `priceInRupees`, `timeoutMs`, `ttlSeconds`.

## Solver

Weighted union-find holding exact size ratios. When a new link disagrees with the
existing ratio, that is a contradiction. The explanation is the shortest path of source
locations between the two facts that disagree.

## Verdicts

| Verdict | Meaning | CLI exit code |
|---|---|---|
| proven | Every step rests on known facts | 1 |
| possible | At least one step relies on the name model; ask the user to confirm | 0 |
| unknown | Not enough evidence, stated openly | 0 |

A model guess can never produce "proven".

## Name model

A small neural network over character n-grams reads an identifier (`cartAmt`,
`sessionTtl`) and returns a probability per unit, plus "none". It runs in the browser.
Below the confidence threshold it answers "unknown". The threshold is chosen on
validation data only.

## Where it stops

- Never runs analysed code.
- Never applies a fix without approval, and re-checks after applying it.
- Says "unknown" instead of guessing.
- Rejects input over 100 KB, and reports syntax errors clearly.

## Threat model

| Threat | How it is closed |
|---|---|
| Pasted code tries to execute | Parsed only; no eval, Function or dynamic import |
| Pasted code injects HTML | Rendered as text; no raw HTML; strict Content Security Policy |
| Huge or deeply nested input freezes the page | 100 KB limit, web worker, 2-second timeout |
| Code leaks to a third party | No network calls after load; CSP `connect-src 'self'` |
| Secrets in the repo | There are none; CI fails if a key pattern appears |

## Measurement

- `eval/planted`: files with one known bug each.
- `eval/clean`: correct files, including GST, discounts and real conversions.
- `eval/heldout`: not opened while building; run once, after the freeze.

Report detection rate, false-alarm rate, counts and 95% Wilson intervals, with the name
model on and off. Publish the misses as well.

## Stack

Strict TypeScript, Vitest, @babel/parser, Vite, React, React Three Fiber, Motion.
Static build, deployed with NOVA.
