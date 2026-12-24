import NumberFlow from '@number-flow/react';
import { lazy, Suspense } from 'react';
import { cn } from '../lib/cn';
import { hasWebGL } from '../lib/webgl';
import { amountParts, type Quantity } from '../format';

const CoinScene = lazy(() => import('./CoinScene'));
const FlutedBackdrop = lazy(() => import('./FlutedBackdrop'));
const MOST_COINS = 1000;

const WORDS = {
  INR: { question: 'For an order worth', unit: 'rupees', should: 'Customer should pay', will: 'This code charges' },
  USD: { question: 'For an order worth', unit: 'dollars', should: 'Customer should pay', will: 'This code charges' },
  time: { question: 'For a delay of', unit: 'minutes', should: 'It should wait', will: 'This code waits' },
} as const;

interface Props {
  /** How many times too large the value is now. 1 means it is right. */
  factor: number;
  /** The factor before a fix was applied, so both piles keep their scale. */
  previousFactor: number;
  quantity: Quantity;
  amount: number;
  dark: boolean;
  /** Leave out to show a fixed amount. */
  onAmount?: (amount: number) => void;
  /** Name the guided demo uses to point here. */
  tour?: string;
}

/** The right amount beside the amount the code produces, as coins drawn to the same scale. */
export function Stage({ factor, previousFactor, quantity, amount, dark, onAmount, tour }: Props) {
  const words = WORDS[quantity];
  const small = Math.min(factor, previousFactor) < 1;
  const base = small ? Math.round(1 / Math.min(factor, previousFactor)) : 1;
  const left = Math.min(base, MOST_COINS);
  const right = Math.min(Math.max(1, Math.round(base * factor)), MOST_COINS);
  const split = left === right ? 0.5 : left > right ? 0.56 : 0.36;
  const real = Math.max(base, Math.round(base * factor));

  return (
    <section data-tour={tour} className="relative isolate min-h-[316px] flex-1 overflow-hidden" aria-label="Effect of this mistake">
      <div className="stage-ground absolute inset-0 -z-10">
        {hasWebGL() && <Suspense><FlutedBackdrop dark={dark} /></Suspense>}
      </div>
      <div className="absolute inset-0">
        {hasWebGL()
          ? <Suspense><CoinScene left={left} right={right} split={split} dark={dark} headroom={onAmount ? 196 : 150} /></Suspense>
          : <FlatCoins left={left} right={right} split={split} />}
      </div>
      {onAmount && <label className="relative mx-6 mt-4 flex w-fit items-baseline gap-1.5 max-sm:mx-4">
        {words.question}
        <input
          type="number" min="1" max="100000" step="any" inputMode="decimal" value={amount || ''}
          className="w-[4.4em] border-b border-muted bg-transparent text-center font-semibold"
          onChange={({ target }) => onAmount(Math.min(100_000, Math.max(0, Number(target.value) || 0)))}
        />
        {words.unit}
      </label>}
      <div className="pointer-events-none relative grid px-6 pt-3 max-sm:items-end max-sm:px-4" style={{ gridTemplateColumns: `${split}fr ${1 - split}fr` }}>
        <Amount label={words.should} amount={amount} quantity={quantity} />
        <Amount label={words.will} amount={amount * factor} quantity={quantity} tone={factor === 1 ? 'right' : 'wrong'} />
      </div>
      {real > MOST_COINS && <p className="absolute right-6 bottom-4 text-[15px]">Showing 1,000 of {real.toLocaleString('en-US')} coins</p>}
    </section>
  );
}

function Amount({ label, amount, quantity, tone }: { label: string; amount: number; quantity: Quantity; tone?: 'right' | 'wrong' }) {
  const { value, format, locales, suffix } = amountParts(amount, quantity);
  return (
    <div className="min-w-0">
      <p className="text-[17px] max-sm:text-[15px]">{label}</p>
      <NumberFlow
        value={value} format={format} locales={locales} suffix={suffix} willChange
        className={cn('text-[42px] leading-none font-bold tracking-[-0.02em] whitespace-nowrap max-2xl:text-[36px] max-sm:text-[25px]', tone === 'wrong' && 'text-wrong', tone === 'right' && 'text-right-amount', tone && 'text-[60px] font-extrabold max-2xl:text-[50px] max-sm:text-[32px]')}
      />
    </div>
  );
}

/** For browsers without WebGL. */
function FlatCoins({ left, right, split }: { left: number; right: number; split: number }) {
  return (
    <div className="grid h-full content-end px-6 pb-6" style={{ gridTemplateColumns: `${split}fr ${1 - split}fr` }}>
      {[left, right].map((count, side) => (
        <div key={side} className="flex flex-wrap content-start gap-1 pr-6 max-sm:gap-[3px]">
          {Array.from({ length: count }, (_, index) => <i key={index} className={cn('flat-coin rounded-full', Math.max(left, right) > 200 ? 'size-1.5 max-sm:size-[3px]' : 'size-4 max-sm:size-2.5')} />)}
        </div>
      ))}
    </div>
  );
}
