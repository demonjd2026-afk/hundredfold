import { Check } from 'lucide-react';
import { ToggleGroup } from 'radix-ui';
import { useMemo, useState } from 'react';
import { Editor } from '../components/Editor';
import { Inside } from '../components/Inside';
import { Proof } from '../components/Proof';
import { toneStyle } from '../components/ui/card';
import { SlidingHighlight } from '../components/ui/sliding-tab';
import { Result, type Applied } from '../components/Result';
import { cn } from '../lib/cn';
import { examples } from '../examples';
import { quantityOf, type Quantity } from '../format';
import type { CheckedFinding } from '../protocol';
import { useCheck } from '../useCheck';

const DEFAULT_AMOUNTS: Record<Quantity, number> = { INR: 499, USD: 49, time: 30 };
const GUIDE = [
  { tone: 'green', text: 'Pick an example or paste code' },
  { tone: 'coral', text: 'Read what is wrong, and why' },
  { tone: 'blue', text: 'Approve the fix' },
] as const;
const NO_STEPS: CheckedFinding['path'] = [];

interface Props { dark: boolean; slug: string | undefined }

/** The checker itself: paste code, read the proof, approve the fix. */
export default function Demo({ dark, slug }: Props) {
  const [source, setSource] = useState(() => (examples.find((example) => example.slug === slug) ?? examples[0]!).source);
  const [selected, setSelected] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  const [amounts, setAmounts] = useState(DEFAULT_AMOUNTS);
  const [applied, setApplied] = useState<Applied>();
  const check = useCheck(source);

  const current = check?.source === source;
  const proven = useMemo(() => check?.findings.filter(({ verdict }) => verdict === 'proven') ?? [], [check]);
  const index = Math.min(selected, Math.max(0, proven.length - 1));
  const finding = proven[index];

  // Which of the three guide steps comes next. After a fix, all three are done.
  const stage = applied ? 3 : finding ? 1 : 0;

  function replaceSource(next: string) {
    setSource(next);
    setSelected(0);
    setActive(null);
    setApplied(undefined);
  }

  function applyFix() {
    if (!finding?.fix || !current) return;
    replaceSource(finding.fix.fixed);
    setApplied({ fix: finding.fix, source, quantity: quantityOf(finding.expectedUnit), factor: finding.errorFactor ?? 1 });
  }

  return (
    <>
      <div className="grid items-center gap-x-8 gap-y-3 py-4 lg:grid-cols-[auto_minmax(0,1fr)]">
        <h1 className="pl-1 text-[30px] leading-tight font-bold tracking-[-0.02em]">Live demo</h1>
        <ol className="grid gap-2.5 sm:grid-cols-3">
          {GUIDE.map(({ tone, text }, step) => (
            <li key={text} style={toneStyle(tone)} aria-current={step === stage ? 'step' : undefined} className={cn('card flex items-center gap-3 py-2 pl-2.5 transition-opacity', step !== stage && 'opacity-65')}>
              <span className="tile size-8! text-[17px]!">{step < stage ? <Check aria-label="Done" strokeWidth={3} className="mb-[3px] size-4" /> : step + 1}</span>{text}
            </li>
          ))}
        </ol>
      </div>

      <div className="grid gap-5 lg:h-[clamp(640px,calc(100vh-190px),1200px)] lg:grid-cols-[minmax(0,9fr)_minmax(0,11fr)]">
        <div data-tour="editor" className="grid min-h-0 grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden rounded-2xl border border-line bg-surface shadow-panel">
          <ToggleGroup.Root
            type="single" aria-label="Examples" className="isolate grid grid-cols-2 gap-1 border-b xl:grid-cols-4 border-line bg-page/60 p-2"
            value={examples.find((example) => example.source === source)?.name ?? ''}
            onValueChange={(name) => { const next = examples.find((example) => example.name === name); if (next) replaceSource(next.source); }}
          >
            {examples.map(({ slug: id, name, source: code }) => (
              <ToggleGroup.Item key={name} data-tour={`example-${id}`} value={name} className="relative flex-1 cursor-pointer rounded-lg px-3 py-2 leading-tight font-medium whitespace-nowrap text-muted transition-colors hover:text-ink data-[state=on]:text-ink">
                {code === source && <SlidingHighlight group="example" className="rounded-lg border border-line bg-surface shadow-[0_2px_8px_-2px_#00000026,inset_0_-2px_0_var(--gold)]" />}
                {name}
              </ToggleGroup.Item>
            ))}
          </ToggleGroup.Root>
          <Editor value={source} path={current && finding ? finding.path : NO_STEPS} active={active} onChange={(next) => { if (next !== source) replaceSource(next); }} />
          <p className="border-t border-line px-5 py-3 text-muted">Paste your own code. It is checked in this tab and never sent.</p>
        </div>
        <Result
          check={check} current={current} proven={proven} index={index} applied={applied} amounts={amounts} dark={dark}
          onIndex={(next) => { setSelected(next); setActive(null); }}
          onAmount={(quantity, amount) => setAmounts({ ...amounts, [quantity]: amount })}
          onApply={applyFix}
          onUndo={() => { if (applied) replaceSource(applied.source); }}
        />
      </div>

      <Proof finding={finding} units={check?.units ?? []} active={active} onActive={setActive} />
      <Inside check={check} tried={finding?.fix?.tried} />
    </>
  );
}
