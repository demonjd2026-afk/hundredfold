import { ArrowRight, DollarSign, IndianRupee, Play, Timer } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Limits } from '../components/Limits';
import { Stage } from '../components/Stage';
import { Terminal } from '../components/Terminal';
import { Button, LinkButton } from '../components/ui/button';
import { toneStyle } from '../components/ui/card';
import { startTour, useTour } from '../tour/tour';
import { useCheck } from '../useCheck';

const BUG = 'razorpay.orders.create({ amount: totalPaise * 100 });';

const MISTAKES = [
  { slug: 'razorpay', tone: 'coral', Icon: IndianRupee, code: 'amount: total * 100', cause: 'The total was already in paise.', effect: 'A ₹499 order is charged as ₹49,900.' },
  { slug: 'stripe', tone: 'blue', Icon: DollarSign, code: 'amount: priceInDollars', cause: 'Stripe takes cents.', effect: 'A $49 order is charged as $0.49.' },
  { slug: 'timer', tone: 'amber', Icon: Timer, code: 'setTimeout(logOut, LIMIT_SECONDS)', cause: 'Timers take milliseconds.', effect: 'A 30-minute session ends after 1.8 seconds.' },
] as const;

const QUIET = [
  { tone: 'teal', title: 'The type checker', text: 'Paise and rupees are both “number”, so the types match.' },
  { tone: 'plum', title: 'The linter', text: 'Multiplying by 100 is perfectly good style.' },
  { tone: 'green', title: 'The tests', text: 'They pass when the test repeats the same wrong assumption.' },
] as const;

export function Home({ dark }: { dark: boolean }) {
  return (
    <>
      <section className="grid items-stretch gap-5 pt-5 lg:min-h-[max(560px,calc(100vh-122px))] lg:grid-cols-[minmax(0,10fr)_minmax(0,12fr)]">
        <div className="box flex flex-col justify-center rounded-3xl">
          <h1 className="text-[clamp(38px,4.7vw,118px)] leading-[0.99] font-bold tracking-[-0.035em] text-balance">Your code compiles. Your customer just paid 100 times too much.</h1>
          <p className="mt-7 max-w-[50ch] text-[clamp(18px,1.4vw,28px)] leading-[1.42] text-muted">Hundredfold finds where JavaScript mixes up rupees and paise, dollars and cents, or seconds and milliseconds. It proves each mistake line by line, then offers a fix it has already checked.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button look="primary" onClick={() => void startTour()} className="px-6 py-3 text-[18px]"><Play aria-hidden="true" className="size-[18px]" />Watch the demo</Button>
            <LinkButton href="#/demo" className="px-6 py-3 text-[18px]">Try it yourself</LinkButton>
          </div>
          <p className="mt-3 text-muted">The demo plays on the real app and takes about two minutes. Stop it any time.</p>
        </div>
        <LiveLine dark={dark} />
      </section>

      <section className="box mt-5">
        <h2 className="section-title">Three mix-ups, one cause</h2>
        <p className="mt-2 text-muted">To the computer these are all just numbers. The unit exists only in the developer’s head, so nothing complains when it is wrong.</p>
        <ul className="mt-6 grid gap-4 lg:grid-cols-3">
          {MISTAKES.map(({ slug, tone, Icon, code, cause, effect }, index) => (
            <li key={slug} className="min-w-0">
              <a href={`#/demo/${slug}`} style={toneStyle(tone)} className="card group flex h-full flex-col transition hover:-translate-y-0.5 hover:border-(--tone)">
                <span className="flex items-center gap-3">
                  <span className="tile">{index + 1}</span>
                  <code className="min-w-0 font-mono text-[15.5px] font-semibold wrap-anywhere max-sm:text-[13.5px]">{code}</code>
                  <Icon aria-hidden="true" strokeWidth={1.6} className="ml-auto size-7 shrink-0 text-(--tone)" />
                </span>
                <span className="mt-6 text-[clamp(23px,1.9vw,36px)] leading-[1.1] font-bold tracking-[-0.015em] text-balance">{effect}</span>
                <span className="mt-2 text-muted">{cause}</span>
                <span className="mt-auto flex items-center gap-2 pt-6 font-semibold text-(--tone)">See it proven<ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-1" /></span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="box">
          <h2 className="section-title">Why your other tools stay quiet</h2>
          <ol className="mt-5 grid gap-3">
            {QUIET.map(({ tone, title, text }, index) => (
              <li key={title} style={toneStyle(tone)} className="card flex items-center gap-4 py-3.5"><span className="tile">{index + 1}</span><p><span className="block font-semibold">{title}</span><span className="text-muted">{text}</span></p></li>
            ))}
          </ol>
          <p className="mt-5">Hundredfold follows the value through the file and shows where the units stop agreeing. It also runs from the command line, so it can block a bad change.</p>
        </div>
        <Terminal
          title="Command-line output, shortened"
          lines={[
            { kind: 'command', text: 'hundredfold check examples/checkout' },
            { kind: 'bad', text: 'examples/checkout/checkout.js:12 proven' },
            { text: 'The Razorpay amount expects paise,' },
            { text: 'but this value is 100 times too large.' },
            { text: '  1. 7:24   item.unitPricePaise' },
            { text: '  2. 7:24   item.unitPricePaise * item.quantity' },
            { text: '     …' },
            { text: '  6. 12:11  total * 100' },
            { kind: 'command', text: 'echo $?' },
            { text: '1' },
          ]}
        />
      </section>

      <Limits />
    </>
  );
}

/** One line of code, checked by the real engine. Removing the mistake changes the scene. */
function LiveLine({ dark }: { dark: boolean }) {
  const [fixed, setFixed] = useState(false);
  const finding = useCheck(BUG)?.findings[0];
  const touring = useTour() !== undefined;
  useEffect(() => { if (touring) setFixed(false); }, [touring]);
  const source = fixed && finding?.fix ? finding.fix.fixed : BUG;
  return (
    <div data-tour="hero-card" className="flex min-h-[500px] flex-col overflow-hidden rounded-3xl border border-line bg-surface shadow-panel">
      <Stage tour="hero-stage" factor={fixed ? 1 : finding?.errorFactor ?? 100} previousFactor={100} quantity="INR" amount={499} dark={dark} />
      <div data-tour="hero-code" className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-line px-6 py-5 max-sm:px-4">
        <code className="font-mono text-[14px] leading-relaxed wrap-anywhere max-sm:text-[13px]">{source}</code>
        <Button data-tour="hero-fix" look={fixed ? 'outline' : 'primary'} disabled={!finding?.fix} onClick={() => setFixed(!fixed)} className={fixed ? 'px-5 py-2.5 text-[17px]' : ''}>{fixed ? 'Put it back' : finding?.fix?.title ?? 'Remove * 100'}</Button>
      </div>
    </div>
  );
}
