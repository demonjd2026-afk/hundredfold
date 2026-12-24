export interface Example { slug: string; name: string; source: string }

export const examples: Example[] = [
  {
    slug: 'razorpay',
    name: 'Razorpay order',
    source: `const cart = [
  { name: 'Field notebook', unitPricePaise: 42900, quantity: 1 },
  { name: 'Pencil set', unitPricePaise: 3500, quantity: 2 },
];

const total = cart.reduce(
  (sum, item) => sum + item.unitPricePaise * item.quantity,
  0,
);

razorpay.orders.create({
  amount: total * 100,
  currency: 'INR',
});
`,
  },
  {
    slug: 'stripe',
    name: 'Stripe payment',
    source: `async function charge(order) {
  const subtotal = order.itemsDollars + order.shippingDollars;
  const amount = subtotal - order.discountDollars;

  return stripe.paymentIntents.create({
    amount,
    currency: 'usd',
    customer: order.customerId,
  });
}
`,
  },
  {
    slug: 'timer',
    name: 'Session timer',
    source: `const SESSION_LIMIT_SECONDS = 30 * 60;

function startSession(session) {
  session.openedAt = Date.now();
  setTimeout(() => session.end(), SESSION_LIMIT_SECONDS);
}
`,
  },
  {
    slug: 'correct',
    name: 'Correct code',
    source: `const PAISE_PER_RUPEE = 100;

function toPaise(rupees) {
  return Math.round(rupees * PAISE_PER_RUPEE);
}

razorpay.orders.create({
  amount: toPaise(cart.totalRupees),
  currency: 'INR',
});
`,
  },
];
