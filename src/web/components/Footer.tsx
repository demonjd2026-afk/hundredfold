import { ArrowUpRight } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../lib/cn';
import { REPOSITORY } from '../links';

const LINKS = [
  { title: 'See it work', links: [['Guided demo', '#/watch'], ['Razorpay order', '#/demo/razorpay'], ['Stripe payment', '#/demo/stripe'], ['Session timer', '#/demo/timer']] },
  { title: 'Look inside', links: [['How it was built', '#/built'], ['Source code', REPOSITORY], ['The solver', `${REPOSITORY}/blob/main/src/engine/solver.ts`], ['The tests', `${REPOSITORY}/tree/main/src/engine`]] },
] as const;

/** Closes on the idea itself: one slab in cream for the right price, ninety-nine in gold for the mistake. */
export function Footer() {
  return (
    <footer className="mt-5 overflow-hidden rounded-3xl bg-[#0b3528] text-[#fff6df]">
      <div className="grid gap-x-16 gap-y-10 px-[clamp(22px,3vw,60px)] pt-[clamp(32px,3.6vw,68px)] lg:grid-cols-[minmax(0,1fr)_auto_auto]">
        <div>
          <p className="max-w-[17ch] text-[clamp(30px,3.4vw,66px)] leading-[1.02] font-bold tracking-[-0.03em]">Check the units before your customer does.</p>
          <a href="#/demo" className="mt-7 inline-flex rounded-xl bg-[#e8c06c] px-6 py-3 text-[18px] font-semibold text-[#1d1502] transition hover:brightness-110 active:scale-[0.98]">Open the live demo</a>
        </div>
        {LINKS.map(({ title, links }) => (
          <nav key={title} aria-label={title} className="min-w-[180px]">
            <h2 className="text-[#e8c06c]">{title}</h2>
            <ul className="mt-3 grid gap-2.5 text-[18px]">
              {links.map(([name, href]) => {
                const external = href.startsWith('https');
                return <li key={name}><a href={href} {...(external && { target: '_blank', rel: 'noreferrer' })} className="inline-flex items-center gap-1.5 underline decoration-transparent underline-offset-[6px] transition-colors hover:decoration-[#e8c06c]">{name}{external && <ArrowUpRight aria-hidden="true" className="size-4 text-[#e8c06c]" />}</a></li>;
              })}
            </ul>
          </nav>
        ))}
      </div>

      <div aria-hidden="true" className="mt-[clamp(36px,4vw,72px)] flex h-[clamp(34px,4vw,72px)] items-end gap-[0.28%] px-[clamp(22px,3vw,60px)]">
        {Array.from({ length: 100 }, (_, index) => (
          <motion.i key={index} className={cn('h-full flex-1 origin-bottom rounded-[1px]', index === 0 ? 'bg-[#fff6df]' : 'bg-[#e8c06c]')} initial={{ scaleY: 0.12, opacity: index ? 0.35 : 1 }} whileInView={{ scaleY: 1, opacity: 1 }} viewport={{ once: true, amount: 0.6 }} transition={{ delay: index * 0.007, duration: 0.45, ease: 'easeOut' }} />
        ))}
      </div>
      <div className="flex flex-wrap justify-between gap-x-10 gap-y-1 px-[clamp(22px,3vw,60px)] pt-4 pb-7 text-[#b9d3c4]">
        <p>The first bar is what the customer owed. The other 99 are the bug.</p>
        <p>Made for Build With NOVA 2.0. Amounts are illustrations, and no payment is made.</p>
      </div>
    </footer>
  );
}
