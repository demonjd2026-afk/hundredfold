/** The four prompts, exactly as NOVA's receipts store them, and what each run produced. */
export const PROMPTS = {
  engine: `Read @SPEC.md. Build ONLY the engine and its tests in src/engine.
No UI, no CLI, no name model yet.

Use strict TypeScript, Vitest and @babel/parser. Follow the units, inference rules,
known facts, solver and verdicts exactly as SPEC.md states them.

Each finding has: verdict, expected unit, actual unit, error factor, and the shortest
path of source locations (line, column, code) that proves it.

Write these tests first, then the engine:
1. const total = subtotalPaise + shippingPaise; Razorpay amount: total * 100
   -> proven, 100 times too large
2. Razorpay amount: priceInRupees -> proven, 100 times too small
3. Razorpay amount: priceInRupees * 100 -> clean
4. setTimeout(fn, ttlSeconds) -> proven, 1000 times too small
5. Date.now() + ttlSeconds -> proven
6. Date.now() + ttlSeconds * 1000 -> clean
7. Date.now() + 24 * 60 * 60 * 1000 -> clean
8. totalPaise * 18 / 100, totalPaise * rate / 100, and
   totalPaise * (100 - discount) / 100 -> all clean
9. Math.round(priceInRupees * 100) as a Razorpay amount -> clean
10. pricePaise * quantity as a Razorpay amount -> clean
11. An amount with an unclear name -> unknown, never proven
12. Adding an INR amount to a USD amount -> proven, different currencies
13. Invalid syntax -> a clear error, no crash
14. Input over 100 KB -> rejected

Add a .gitignore covering node_modules and dist.
Do not commit or push; I will do that myself.

Run the tests and show me the full output. Do not weaken a test to make it pass.
If a test and SPEC.md disagree, stop and ask me.`,
  rebuild: `Read @SPEC.md again (rules 8-13 and the known facts changed) and
@src/engine/acceptance.test.ts. The current engine passes its first tests but fails
on real code. Rebuild the core of src/engine/index.ts; do not patch it case by case.

Design:
1. Resolve lexical scopes first, so every variable is a distinct symbol.
2. Walk the code once and generate constraints between symbols, expressions and
   known facts. Each constraint carries its exact ratio and source location.
3. Solve them with the weighted union-find. Every proven finding must come from a
   contradiction in the solver, not from a separate special-case check.
4. Build the proof path by breadth-first search over only the constraints that
   connect the two contradicting facts, ordered from source to sink.
5. Parse decimal literals into exact BigInt rationals.

Split it into small files: units, names, scopes, constraints, solver, explain, index.
Keep the exported types and the analyze() signature.

Do not edit acceptance.test.ts or engine.test.ts. Do not special-case test strings.
If two tests truly conflict, stop and show me which ones.
Do not commit or push.

Run npm test and npm run lint until both pass, then show me the full output.`,
  cli: `The engine in src/engine is finished and tested. Do not change anything in src/engine.

Add a command-line tool in src/cli that uses analyze() from src/engine/index.ts.
- \`hundredfold check <path>\` scans .js, .jsx, .ts and .tsx files, skipping
  node_modules, dist and .git.
- For each finding print file:line, the verdict, the message, then the proof path as
  numbered steps. Use colour only when the output is a terminal.
- \`--json\` prints machine-readable output.
- Exit code 1 only when there is a proven finding, 2 for a tool error, otherwise 0.
- Never execute the files it scans.

Use tsx to run it. Add a package script "hundredfold".
Add examples/checkout/checkout.js: a small, correct Razorpay checkout whose cart
totals are in paise.
Change the "lint" script so it runs the type check and then
hundredfold check examples/checkout.
Add tests for the three exit codes and --json, using temporary files.

Do not commit or push. Run npm test and npm run lint and show me the full output.`,
  resume: `Your limit was reset. Carry on from where you stopped. Do not redo steps that are already done.`,
};
