<p align="center">
  <a href="https://youtu.be/-GL8pgVUt5g"><img src="docs/demo-thumbnail.png" alt="Watch the Hundredfold demo on YouTube: 499 rupees charged as 49,900 because of one wrong unit" width="820"></a>
</p>

<h1 align="center">Hundredfold</h1>

<p align="center"><strong>Your code compiles. Your customer just paid 100 times too much.</strong><br>
Hundredfold finds where JavaScript and TypeScript mix up rupees and paise, dollars and cents, or seconds and milliseconds. It proves each mistake line by line, then offers a fix it has already checked.</p>

<p align="center">
  <a href="https://hundredfold.runnova.ai"><strong>Live app</strong></a> ·
  <a href="https://youtu.be/-GL8pgVUt5g"><strong>Demo video</strong></a> ·
  <a href="#run-it"><strong>Run it</strong></a> ·
  <a href="#how-accurate-is-it"><strong>Accuracy</strong></a> ·
  <a href="#how-nova-was-used"><strong>How NOVA was used</strong></a>
</p>

<p align="center">
  <a href="https://hundredfold.runnova.ai"><img alt="Live app hosted by NOVA" src="https://img.shields.io/badge/live%20app-hosted%20by%20NOVA-7d3f98"></a>
  <a href="https://youtu.be/-GL8pgVUt5g"><img alt="Demo video on YouTube" src="https://img.shields.io/badge/demo%20video-YouTube-FF0000?logo=youtube&logoColor=white"></a>
  <a href="#tests"><img alt="Tests: 122 passing" src="https://img.shields.io/badge/tests-122%20passing-0f7a56"></a>
  <img alt="Node 22+" src="https://img.shields.io/badge/node-22%2B-brightgreen">
  <img alt="TypeScript: strict" src="https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-087EA4?logo=react&logoColor=white">
  <img alt="API keys: none" src="https://img.shields.io/badge/API%20keys-none-946200">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

Made by [Jayanth Dolai](https://www.linkedin.com/in/jayanth-dolai-7b115213a/) for **Build With NOVA 2.0**, in the AI for Developers track.

## Demo video

**[▶ Watch on YouTube (2:45)](https://youtu.be/-GL8pgVUt5g)**: a ₹499 order charged as ₹49,900, the proof and the fix, the Stripe and timer mistakes, how NOVA CLI was used, and the tech stack.

## Contents

- [At a glance](#at-a-glance)
- [The problem](#the-problem)
- [What it does](#what-it-does)
- [How NOVA was used](#how-nova-was-used)
- [Architecture](#architecture)
- [Try it in a minute](#try-it-in-a-minute)
- [Run it](#run-it)
- [The command line](#the-command-line)
- [How accurate is it](#how-accurate-is-it)
- [Tests](#tests)
- [Security](#security)
- [Project layout](#project-layout)
- [Where it stops](#where-it-stops)
- [Built with](#built-with)
- [License](#license)

## At a glance

| | |
|---|---|
| **What it is** | A checker that finds unit mistakes in JavaScript and TypeScript |
| **What it catches** | Rupees used as paise, dollars used as cents, and seconds used as milliseconds, and the other way round |
| **How it decides** | It reports a mistake only when two facts in the code contradict each other. No AI model decides anything, so the same code always gives the same answer |
| **What you get** | The line, the size of the mistake, the path that proves it, and a fix that has already been checked |
| **Where it runs** | In the browser, and on the command line so a build can refuse a bad change |
| **Accuracy** | 23 of 30 planted mistakes found, with no false alarms on the 30 correct versions. [The misses are listed too](#how-accurate-is-it) |

## The problem

```js
const total = cart.reduce((sum, item) => sum + item.unitPricePaise * item.quantity, 0);

razorpay.orders.create({ amount: total * 100, currency: 'INR' });
```

Razorpay expects paise, and `total` is already in paise. A ₹499 order is charged as ₹49,900. The type checker sees two numbers, the linter sees good style, and a test that repeats the same assumption passes.

## What it does

1. Reads the units your code already states, from names (`pricePaise`, `delayMs`), conversions (`* 100`) and known APIs (Razorpay, Stripe, timers, dates, JWT).
2. Follows each value through variables, sums, functions and objects in the file.
3. Reports a mistake only when two of those facts contradict each other, and shows the shortest path between them.
4. Tries small edits, checks the whole file again with each one, and offers one that passes. Nothing changes until you press the button.

## How NOVA was used

The [How it was built](https://hundredfold.runnova.ai/#/built) page shows the real prompts and results, step by step.

| Step | What NOVA did | Result |
|---|---|---|
| **Set the rules** | `nova init` wrote [`.nova/policy.yml`](.nova/policy.yml) | Tests and lint must pass before any work counts as done |
| **Ask for an engine** | NOVA CLI wrote the first engine and its tests | All 16 of its tests passed, but only 4 of 28 harder snippets |
| **Rebuild it properly** | From a stricter prompt, NOVA CLI rebuilt it as a real solver | 75 of 86 checks passed |
| **Add the command line** | NOVA CLI built the tool, its tests and the example shop | Test, lint and type check passed |
| **Turn it into a gate** | Lint now runs Hundredfold, and `nova verify` requires lint | Correct code goes through |
| **Try to break it** | The 100 times bug was planted in the example shop | Every test still passed, and `nova verify` refused the change |
| **Put it live** | `nova deploy` pressed every control in a real browser first | 17 of 17 controls worked, and the site went live |

So NOVA helped build the checker, and the checker now guards NOVA's work. After NOVA's rebuild, the engine was reworked outside NOVA until every check passed. The web interface was also built outside NOVA.

## Architecture

![Architecture: the browser and the command line share one engine, which feeds a fix finder and two decision points](docs/architecture.png)

The solver treats units like an equation. Every value gets a node, and every step in the code links two nodes with an exact ratio. If the ends of a path both say paise but the path multiplies by 100, both cannot be true, so the mistake is proven. Ratios are exact fractions held as BigInt, never rounded decimals.

## Try it in a minute

1. Open the [live demo](https://hundredfold.runnova.ai/#/demo). It starts with a Razorpay order that charges 100 times too much.
2. Read the headline, then scroll down to see the path from the price to the payment.
3. Press **Remove \* 100**. The file is checked again, and the two amounts match.
4. Open **Stripe payment** and **Session timer** for the same mistake in dollars and in time.
5. Open **Correct code**, multiply the amount by 100 in the editor, and watch it get caught.

You can also paste your own code. It is checked in the tab and never sent.

## Run it

You need Node 22 or newer.

```sh
git clone https://github.com/demonjd2026-afk/hundredfold.git
cd hundredfold
npm install
npm run dev        # the website, with live reload
npm test           # 122 tests
npm run lint       # type check, then Hundredfold on the example shop
npm run eval       # the accuracy numbers below
npm run build      # the static site, in dist/
```

## The command line

```sh
npm run hundredfold -- check examples/checkout
```

The example shop is correct, so this prints `No findings.` Change `amount: total` to `amount: total * 100` in `examples/checkout/checkout.js` and run it again (output shortened):

```
examples/checkout/checkout.js:12 proven The Razorpay amount expects paise, but this value is 100 times too large.
  1. examples/checkout/checkout.js:7:24 item.unitPricePaise
  2. examples/checkout/checkout.js:7:24 item.unitPricePaise * item.quantity
  ...
  6. examples/checkout/checkout.js:12:11 total * 100
```

| Exit code | Meaning |
|---|---|
| 0 | Nothing was proven wrong |
| 1 | At least one mistake is proven, so a build can stop here |
| 2 | The tool could not run |

Add `--json` for output that another program can read.

## How accurate is it

Both tests were run after the checker was finished, and it was not changed afterwards.

**Planted mistakes.** 30 correct snippets, each with a twin that has one unit mistake.

| | Result | 95% interval |
|---|---|---|
| Mistakes found | 23 of 30 (77%) | 59 to 88% |
| False alarms on the correct twins | 0 of 30 | 0 to 11% |

It missed all 5 snippets where the unit is known only from a comment, an unclear name, an imported function or a library it does not know. It also missed 2 of the other 25: `payablePaise / 100` and `paidCents * share / 100`. The snippets were written by the maker of this project, so read this as a check, not as proof for all code. They are in [`eval/cases.ts`](eval/cases.ts).

**Real code.** 2,878 files (323,096 lines) from 20 published npm packages, including Stripe, Razorpay, Express and Mongoose. It reported 4 proven mistakes. Each one was read by hand, and all 4 are false alarms: a name that means nanoseconds in `pino`, a function that accepts two units in `razorpay`, and one mixed return value that appears twice in `bullmq`. That is about 1 false alarm in 80,000 lines.

## Tests

```sh
npm test
```

| File | Tests | What it covers |
|---|---|---|
| `src/engine/acceptance.test.ts` | 70 | The rules in [`SPEC.md`](SPEC.md): names, conversions, percentages, scopes and known APIs |
| `src/engine/realistic.test.ts` | 21 | Longer code: carts, helpers, running totals and TypeScript casts |
| `src/engine/engine.test.ts` | 18 | The solver, proof paths, odd input and size limits |
| `src/fix/fix.test.ts` | 8 | Suggested fixes, and the cases where no fix is offered |
| `src/cli/cli.test.ts` | 5 | Output, JSON and exit codes |

Also checked by hand or by script: the production build, light and dark themes, and layouts from phone to wide desktop in Chrome. Not tested: Safari, Firefox and screen readers.

## Security

| Risk | What stops it |
|---|---|
| Pasted code runs | It is only parsed. It is never evaluated or imported. |
| Pasted code is sent somewhere | The page's security policy blocks all connections. There is no server, account or API key. |
| A huge file freezes the page | Files over 100 KB are refused, and a check is stopped after 2 seconds. |
| A wrong fix is applied | Each fix is checked first, applied only when you press the button, and can be undone. |

The security policy is not set inside sandboxed preview frames, where it would block the page itself.

`npm audit` reported no known vulnerabilities on 25 December 2026.

## Project layout

```
src/
  engine/           the checker, with no web or file code in it
    index.ts        analyze(): source text in, findings out
    scopes.ts       which name is which variable
    names.ts        units stated by names, such as pricePaise
    constraints.ts  turns code into facts and links
    solver.ts       weighted union-find with exact ratios
    units.ts        units and BigInt fractions
    explain.ts      the message and the path that proves it
  fix/              tries small edits and keeps one that passes
  cli/              the command line tool
  web/              the site: React pages, editor, 3D coins
    worker.ts       runs the engine off the main thread
eval/               30 correct snippets and their planted mistakes
examples/checkout/  a small, correct Razorpay checkout
docs/               architecture diagram and demo thumbnail
.nova/policy.yml    the rules NOVA enforces
SPEC.md             units, rules and verdicts the engine follows
```

## Where it stops

- It covers rupees and paise, dollars and cents, and milliseconds, seconds and minutes. Other units are ignored.
- It checks one file at a time and does not follow values between files.
- If nothing states a unit, it says "unknown" instead of guessing.
- A misleading name can cause a false alarm, as the real code test shows.

## Built with

- **Engine:** TypeScript, Babel parser, BigInt
- **Command line:** NOVA CLI, tsx
- **Interface:** React, Vite, Tailwind CSS, Radix, CodeMirror
- **Motion and 3D:** React Three Fiber, Three.js, Motion, Paper Shaders, NumberFlow, parts adapted from Magic UI
- **Checks and hosting:** Vitest, NOVA

Every library, icon set and font is credited with its licence on the [How it was built](https://hundredfold.runnova.ai/#/built) page.

## License

[MIT](LICENSE)
