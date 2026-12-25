/**
 * 30 correct snippets, each with a twin that differs by one planted unit mistake.
 * Units were labelled from the documentation of each API, before the checker was run on them.
 */
export interface Case { name: string; group: 'money' | 'time' | 'hidden'; code: string; from: string; to: string }

export const cases: Case[] = [
  // Money
  { name: 'razorpay from rupees', group: 'money', code: `const priceRupees = Number(form.price);\nconst order = await razorpay.orders.create({ amount: Math.round(priceRupees * 100), currency: 'INR' });`, from: 'priceRupees * 100', to: 'priceRupees' },
  { name: 'razorpay sum with delivery', group: 'money', code: `async function pay(cart) {\n  const goodsPaise = cart.lines.reduce((acc, line) => acc + line.costPaise * line.count, 0);\n  const deliveryPaise = goodsPaise > 50000 ? 0 : 4900;\n  return rzp.orders.create({ amount: goodsPaise + deliveryPaise, currency: 'INR' });\n}`, from: 'amount: goodsPaise + deliveryPaise', to: 'amount: (goodsPaise + deliveryPaise) * 100' },
  { name: 'razorpay options object', group: 'money', code: `const payablePaise = invoice.balancePaise;\nconst options = { amount: payablePaise, currency: 'INR', receipt: invoice.id };\nawait razorpay.orders.create(options);`, from: 'amount: payablePaise', to: 'amount: payablePaise / 100' },
  { name: 'razorpay helper', group: 'money', code: `const asPaise = (rupees: number) => Math.round(rupees * 100);\nexport const start = (plan: Plan) => razorpay.orders.create({ amount: asPaise(plan.feeRupees), currency: 'INR' });`, from: 'asPaise(plan.feeRupees)', to: 'plan.feeRupees' },
  { name: 'razorpay gst', group: 'money', code: `const basePaise = item.pricePaise;\nconst withGst = basePaise + Math.round(basePaise * 0.18);\nawait razorpay.orders.create({ amount: withGst, currency: 'INR' });`, from: 'amount: withGst', to: 'amount: withGst * 100' },
  { name: 'razorpay coupon', group: 'money', code: `const { subtotalPaise, couponPaise } = checkout;\nconst due = Math.max(0, subtotalPaise - couponPaise);\nrazorpay.orders.create({ amount: due, currency: 'INR' });`, from: 'subtotalPaise - couponPaise', to: 'subtotalPaise - couponPaise * 100' },
  { name: 'razorpay class', group: 'money', code: `class Checkout {\n  constructor(private gateway: Razorpay, private totalRupees: number) {}\n  open() {\n    const razorpay = this.gateway;\n    return razorpay.orders.create({ amount: this.totalRupees * 100, currency: 'INR' });\n  }\n}`, from: 'this.totalRupees * 100', to: 'this.totalRupees' },
  { name: 'stripe intent dollars', group: 'money', code: `const intent = await stripe.paymentIntents.create({\n  amount: Math.round(booking.totalDollars * 100),\n  currency: 'usd',\n});`, from: 'booking.totalDollars * 100', to: 'booking.totalDollars' },
  { name: 'stripe intent cents', group: 'money', code: `const amountCents = lines.reduce((n, l) => n + l.unitCents * l.quantity, 0);\nawait stripe.paymentIntents.create({ amount: amountCents, currency: 'usd' });`, from: 'amount: amountCents', to: 'amount: amountCents * 100' },
  { name: 'stripe checkout session', group: 'money', code: `const session = await stripe.checkout.sessions.create({\n  mode: 'payment',\n  line_items: [{ quantity: 1, price_data: { currency: 'usd', unit_amount: ticket.priceCents, product_data: { name: ticket.title } } }],\n});`, from: 'ticket.priceCents', to: 'ticket.priceCents / 100' },
  { name: 'stripe inr', group: 'money', code: `const feeRupees = course.feeRupees;\nawait stripe.paymentIntents.create({ amount: feeRupees * 100, currency: 'inr' });`, from: 'feeRupees * 100', to: 'feeRupees' },
  { name: 'stripe refund part', group: 'money', code: `function refund(charge, share) {\n  const backCents = Math.floor(charge.paidCents * share);\n  return stripe.refunds.create({ charge: charge.id, amount: backCents });\n}`, from: 'charge.paidCents * share', to: 'charge.paidCents * share / 100' },
  { name: 'named display value', group: 'money', code: `const balancePaise = wallet.balancePaise;\nconst balanceRupees = balancePaise / 100;\nrender(balanceRupees.toFixed(2));`, from: 'balancePaise / 100', to: 'balancePaise' },
  { name: 'compare to limit', group: 'money', code: `const LIMIT_PAISE = 5_000_000;\nexport function allowed(order) {\n  return order.totalRupees * 100 <= LIMIT_PAISE;\n}`, from: 'order.totalRupees * 100', to: 'order.totalRupees' },
  // Time
  { name: 'timeout from seconds', group: 'time', code: `const retryAfterSeconds = Number(res.headers.get('retry-after'));\nsetTimeout(tryAgain, retryAfterSeconds * 1000);`, from: 'retryAfterSeconds * 1000', to: 'retryAfterSeconds' },
  { name: 'interval from minutes', group: 'time', code: `const { refreshMinutes } = settings;\nconst everyMs = refreshMinutes * 60 * 1000;\nsetInterval(refresh, everyMs);`, from: 'refreshMinutes * 60 * 1000', to: 'refreshMinutes * 60' },
  { name: 'timeout in ms', group: 'time', code: `const DEBOUNCE_MS = 250;\nlet handle;\nexport function onType() {\n  clearTimeout(handle);\n  handle = setTimeout(search, DEBOUNCE_MS);\n}`, from: 'search, DEBOUNCE_MS', to: 'search, DEBOUNCE_MS * 1000' },
  { name: 'jwt expiry', group: 'time', code: `const ttlSeconds = 15 * 60;\nconst nowSeconds = Math.floor(Date.now() / 1000);\nconst token = jwt.sign({ sub: user.id, exp: nowSeconds + ttlSeconds }, key);`, from: 'Date.now() / 1000', to: 'Date.now()' },
  { name: 'jwt issued at', group: 'time', code: `const token = jwt.sign({ sub: id, iat: Math.floor(Date.now() / 1000) }, key);`, from: 'Math.floor(Date.now() / 1000)', to: 'Date.now()' },
  { name: 'expiry date', group: 'time', code: `const lifetimeSeconds = 3600;\nconst expires = new Date(Date.now() + lifetimeSeconds * 1000);`, from: 'lifetimeSeconds * 1000', to: 'lifetimeSeconds' },
  { name: 'elapsed', group: 'time', code: `const startedMs = Date.now();\nawait job();\nconst tookSeconds = (Date.now() - startedMs) / 1000;\nlog(tookSeconds);`, from: '(Date.now() - startedMs) / 1000', to: 'Date.now() - startedMs' },
  { name: 'sleep helper', group: 'time', code: `const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));\nconst backoffSeconds = 2 ** attempt;\nawait sleep(backoffSeconds * 1000);`, from: 'sleep(backoffSeconds * 1000)', to: 'sleep(backoffSeconds)' },
  { name: 'cache age', group: 'time', code: `const MAX_AGE_SECONDS = 300;\nconst ageMs = Date.now() - entry.savedAtMs;\nconst stale = ageMs > MAX_AGE_SECONDS * 1000;`, from: 'MAX_AGE_SECONDS * 1000', to: 'MAX_AGE_SECONDS' },
  { name: 'token refresh', group: 'time', code: `function schedule(token) {\n  const waitMs = token.expiresInSeconds * 1000 - 5000;\n  setTimeout(renew, waitMs);\n}`, from: 'token.expiresInSeconds * 1000', to: 'token.expiresInSeconds' },
  { name: 'default argument', group: 'time', code: `function poll(run, intervalMs = 5000) {\n  return setInterval(run, intervalMs);\n}\npoll(sync, config.pollSeconds * 1000);`, from: 'config.pollSeconds * 1000', to: 'config.pollSeconds' },
  // Hidden: nothing in the code itself states the unit, only a comment or a person's knowledge
  { name: 'unit only in a comment', group: 'hidden', code: `// price is in rupees\nconst price = row.price;\nawait razorpay.orders.create({ amount: price * 100, currency: 'INR' });`, from: 'price * 100', to: 'price' },
  { name: 'short name', group: 'hidden', code: `const amt = basket.amtRs;\nawait razorpay.orders.create({ amount: amt * 100, currency: 'INR' });`, from: 'amt * 100', to: 'amt' },
  { name: 'other library', group: 'hidden', code: `const holdSeconds = 90;\nawait redis.pexpire('seat:' + id, holdSeconds * 1000);`, from: 'holdSeconds * 1000', to: 'holdSeconds' },
  { name: 'imported helper', group: 'hidden', code: `import { toMinor } from './money';\nawait razorpay.orders.create({ amount: toMinor(cart.totalRupees), currency: 'INR' });`, from: 'toMinor(cart.totalRupees)', to: 'toMinor(toMinor(cart.totalRupees))' },
  { name: 'plain ttl', group: 'hidden', code: `const ttl = env.SESSION_TTL; // seconds\nsetTimeout(logout, ttl * 1000);`, from: 'ttl * 1000', to: 'ttl' },
];
