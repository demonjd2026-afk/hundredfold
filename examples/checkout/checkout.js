const cart = [
  { name: 'Field notebook', unitPricePaise: 42900, quantity: 1 },
  { name: 'Pencil set', unitPricePaise: 3500, quantity: 2 },
];

const total = cart.reduce(
  (sum, item) => sum + item.unitPricePaise * item.quantity,
  0,
);

razorpay.orders.create({
  amount: total,
  currency: 'INR',
});
