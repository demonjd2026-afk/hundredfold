import { CircleHelp, Coins, Hand, MousePointerClick, Timer } from 'lucide-react';
import { Card, TONES } from './ui/card.js';

const LIMITS = [
  { Icon: CircleHelp, title: 'It says “unknown” instead of guessing', text: 'If nothing states the unit of a value, you see that, not a warning. An unclear name is never reported as a mistake.' },
  { Icon: MousePointerClick, title: 'It never edits on its own', text: 'You see the exact line before and after. The code changes only when you press the button, and Undo brings it back.' },
  { Icon: Hand, title: 'It hands over what it cannot settle', text: 'Mixed currencies need an exchange rate, so there is no suggested fix. You decide.' },
  { Icon: Coins, title: 'It covers a small set of units well', text: 'Rupees and paise, dollars and cents, milliseconds, seconds and minutes. It knows Razorpay, Stripe and the browser timers.' },
  { Icon: Timer, title: 'It stops itself', text: 'Files over 100 KB are refused, and a check that takes over 2 seconds is ended.' },
];

export function Limits() {
  return (
    <section className="box mt-5">
      <h2 className="section-title">Where it stops</h2>
      <p className="mt-2 text-muted">A checker that cries wolf gets switched off. These five limits are deliberate.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {LIMITS.map(({ Icon, title, text }, index) => (
          <Card key={title} tone={TONES[index]!} number={index + 1} Icon={Icon} title={title} className="sm:last:col-span-2 xl:last:col-span-1">{text}</Card>
        ))}
      </div>
    </section>
  );
}
