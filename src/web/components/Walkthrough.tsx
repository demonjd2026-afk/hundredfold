import { Check, FileCog, Hammer, Pause, Play, RefreshCw, Rocket, ShieldCheck, ShieldX, TerminalSquare, X } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Tabs } from 'radix-ui';
import { useEffect, useState, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { PROMPTS } from '../novaLog';
import { Terminal, type Line } from './Terminal';
import { Button } from './ui/button';
import { toneStyle } from './ui/card';

const SECONDS_PER_STEP = 9;

interface Step { id: string; time: string; name: string; tone: Parameters<typeof toneStyle>[0]; Icon: typeof Check; typed: string; lines: Line[]; headline: string; receipt?: string; skills?: string; result: ReactNode; lesson: string }

const prompt = (text: string): Line[] => text.split('\n').map((line) => ({ text: line || ' ' }));

const STEPS: Step[] = [
  {
    id: 'rules', time: '20:34', name: 'Set the rules', tone: 'green', Icon: FileCog, typed: 'Typed in the terminal',
    lines: [
      { kind: 'command', text: 'nova init' },
      { text: 'Wrote .nova/policy.yml' },
      { text: '  protected paths:  3' },
      { text: '  required checks:  test, lint' },
      { kind: 'note', text: 'Part of .nova/policy.yml' },
      ...prompt('required_checks:\n  - test\n  - lint\n\napproval_required_for:\n  - git push\n  - database migration\n  - production configuration\n  - dependency install'),
    ],
    headline: 'Two checks must pass before any work counts as done',
    result: <Checks items={[['test', true], ['lint', true]]} label="Required by the policy file" />,
    lesson: 'The rules came before the code. They apply to everyone: a person, NOVA or another agent.',
  },
  {
    id: 'engine', time: '21:07', name: 'Ask for an engine', tone: 'amber', Icon: Hammer, typed: 'Prompt given to NOVA CLI', lines: prompt(PROMPTS.engine), receipt: 'a20685a2db36', skills: 'testing, debug',
    headline: 'All 16 of its tests passed. Then it met realistic code.',
    result: <Score good={4} total={28} label="realistic snippets it judged correctly" />,
    lesson: 'Passing your own tests is not proof. A harder test set was written before asking again.',
  },
  {
    id: 'rebuild', time: '22:22', name: 'Rebuild it properly', tone: 'blue', Icon: RefreshCw, typed: 'Prompt given to NOVA CLI', lines: prompt(PROMPTS.rebuild), receipt: 'f84d1742c7f8', skills: 'debug',
    headline: 'A real solver, and a big jump in quality',
    result: <Score good={75} total={86} label="checks passed after NOVA’s rebuild" />,
    lesson: 'NOVA’s receipt was honest: “No verification ran. This work is unproven.” The engine was then rewritten outside NOVA until all 86 passed.',
  },
  {
    id: 'tool', time: '23:33', name: 'Add the command line', tone: 'plum', Icon: TerminalSquare, typed: 'Prompts given to NOVA CLI', lines: [...prompt(PROMPTS.cli), { text: ' ' }, { kind: 'note', text: '23:41, after a usage limit' }, ...prompt(PROMPTS.resume)], receipt: '76d702944120 and 23ef49493f01',
    headline: 'NOVA built the tool, its tests and the example shop',
    result: <Checks items={[['test', true], ['lint', true], ['typecheck', true]]} label="Checks on NOVA’s receipt" />,
    lesson: 'It also changed the engine, which the prompt had ruled out. One good idea from that was kept, and the rest was put back.',
  },
  {
    id: 'pass', time: '23:50', name: 'Turn it into a gate', tone: 'teal', Icon: ShieldCheck, typed: 'Typed in the terminal',
    lines: [
      { kind: 'note', text: 'package.json, shortened' },
      { text: '"lint": "typecheck && hundredfold check examples/checkout"' },
      { kind: 'command', text: 'nova verify' },
      { kind: 'good', text: 'Status:    PASS' },
      { text: 'Changed:   8 file(s)' },
      { text: 'Ran:       test, lint, typecheck' },
    ],
    headline: 'Correct code goes through',
    result: <Stamp good />,
    lesson: 'Lint now runs Hundredfold, and lint is a required check. So the tool NOVA helped build now checks NOVA’s own work.',
  },
  {
    id: 'fail', time: '23:50', name: 'Try to break it', tone: 'coral', Icon: ShieldX, typed: 'Typed in the terminal',
    lines: [
      { kind: 'note', text: 'Plant the bug: charge 100 times too much' },
      { kind: 'command', text: "sed -i '' 's/amount: total,/amount: total * 100,/' \\\n    examples/checkout/checkout.js" },
      { kind: 'command', text: 'nova verify' },
      { kind: 'bad', text: 'Status:    FAIL' },
      { text: 'Changed:   8 file(s)' },
      { text: 'Ran:       test, lint, typecheck' },
      { kind: 'bad', text: 'Failed:    lint' },
    ],
    headline: 'The 100 times bug is stopped',
    result: <Stamp good={false} />,
    lesson: 'Every test still passed with the bug in place. Only the unit check noticed it.',
  },
  {
    id: 'ship', time: '01:07', name: 'Put it live', tone: 'green', Icon: Rocket, typed: 'Typed inside NOVA CLI, shortened',
    lines: [
      { kind: 'command', text: '\\nova push' },
      { text: '✓ Created, saved as v1 on main' },
      { kind: 'command', text: '\\nova deploy' },
      { kind: 'bad', text: '✗ This version did not pass NOVA’s browser check,' },
      { kind: 'bad', text: '  so nothing was published.' },
      { text: '  No React entry file (src/main.tsx)' },
      { kind: 'note', text: 'The entry file and imports were changed to what NOVA expects' },
      { kind: 'command', text: '\\nova push' },
      { text: '✓ Saved as v2 on main' },
      { kind: 'command', text: '\\nova deploy' },
      { text: '  Tested 17 control(s) + 0 link(s), 0 issue(s) found' },
      { kind: 'good', text: '✓ v2 is live.' },
    ],
    headline: 'NOVA refused the first version, then put the second one live',
    result: <Score good={17} total={17} label="controls NOVA pressed without finding an issue" />,
    lesson: 'NOVA opens the site in a real browser before it publishes anything. This page is hosted by NOVA.',
  },
];

/** Seven recorded steps with NOVA CLI: what was typed, and what came back. */
export function Walkthrough() {
  const [id, setId] = useState(STEPS[0]!.id);
  const [playing, setPlaying] = useState(false);
  const calm = useReducedMotion();
  const index = STEPS.findIndex((step) => step.id === id);

  useEffect(() => {
    if (!playing) return;
    const next = setTimeout(() => {
      if (index === STEPS.length - 1) setPlaying(false);
      else setId(STEPS[index + 1]!.id);
    }, SECONDS_PER_STEP * 1000);
    return () => clearTimeout(next);
  }, [playing, index]);

  function togglePlay() {
    if (!playing && index === STEPS.length - 1) setId(STEPS[0]!.id);
    setPlaying(!playing);
  }

  return (
    <section className="box mt-5">
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <div>
          <h2 className="section-title">How NOVA CLI was used, in seven steps</h2>
          <p className="mt-2 text-muted">These are the real prompts and results from the night of 24 December 2026, in Indian time.</p>
        </div>
        <Button look="primary" onClick={togglePlay}>{playing ? <Pause aria-hidden="true" className="size-4" /> : <Play aria-hidden="true" className="size-4" />}{playing ? 'Pause' : 'Play all steps'}</Button>
      </div>

      <Tabs.Root value={id} onValueChange={(next) => { setId(next); setPlaying(false); }} className="mt-6">
        <Tabs.List aria-label="Steps" className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
          {STEPS.map(({ id: value, name, time, tone, Icon }, position) => (
            <Tabs.Trigger key={value} value={value} data-tour={`step-${value}`} className="step group max-md:last:col-span-2" style={toneStyle(tone)}>
              <span className="flex w-full items-center justify-between"><span className="tile">{position + 1}</span><Icon aria-hidden="true" strokeWidth={1.7} className="size-5 text-(--tone)" /></span>
              <span className="mt-3 block text-left text-[17px] leading-tight font-semibold">{name}</span>
              <span className="mt-0.5 block text-left text-[15px] text-muted tabular-nums">{time}</span>
              {value === id && playing && !calm && <motion.span aria-hidden="true" key={value} className="absolute inset-x-0 bottom-0 h-1 origin-left bg-(--tone)" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: SECONDS_PER_STEP, ease: 'linear' }} />}
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        {STEPS.map(({ id: value, tone, typed, lines, headline, receipt, skills, result, lesson }) => (
          <Tabs.Content key={value} value={value} data-tour="step-panel" className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-4 outline-none lg:h-[470px] lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]" style={toneStyle(tone)}>
            <Terminal title={typed} lines={lines} />
            <motion.div data-tour="step-result" className="card flex flex-col" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.35, ease: 'easeOut' }}>
              <h3 className="text-[clamp(24px,2vw,38px)] leading-[1.1] font-bold tracking-[-0.02em] text-balance">{headline}</h3>
              <div className="my-6 lg:my-auto">{result}</div>
              <p className="border-t border-(--tone)/25 pt-4 text-[18px] leading-normal">{lesson}</p>
              {receipt && <p className="mt-2 text-muted">NOVA receipt <code className="font-mono text-[0.86em]">{receipt}</code>{skills && <>. NOVA skills used: <code className="font-mono text-[0.86em]">{skills}</code></>}</p>}
            </motion.div>
          </Tabs.Content>
        ))}
      </Tabs.Root>
    </section>
  );
}

function Score({ good, total, label }: { good: number; total: number; label: string }) {
  return (
    <div>
      <p className="flex items-baseline gap-3"><span className="text-[clamp(52px,4.6vw,84px)] leading-[0.85] font-bold tracking-[-0.045em] tabular-nums">{good}<span className="text-muted">/{total}</span></span><span className="max-w-[18ch] leading-tight">{label}</span></p>
      <div aria-hidden="true" className="mt-5 flex flex-wrap gap-1.5">
        {Array.from({ length: total }, (_, index) => (
          <motion.i key={index} className={cn('h-5 rounded-[3px]', total > 40 ? 'w-2.5' : 'w-4', index < good ? 'bg-right-amount' : 'bg-wrong/75')} initial={{ opacity: 0, scaleY: 0.2 }} animate={{ opacity: 1, scaleY: 1 }} transition={{ delay: 0.15 + index * (0.7 / total), duration: 0.2 }} />
        ))}
      </div>
    </div>
  );
}

function Checks({ items, label }: { items: [string, boolean][]; label: string }) {
  return (
    <div>
      <p className="text-muted">{label}</p>
      <ul className="mt-3 flex flex-wrap gap-3">
        {items.map(([name], index) => (
          <motion.li key={name} className="flex items-center gap-2.5 rounded-xl border border-(--tone)/35 bg-surface py-3 pr-6 pl-3 font-mono text-[18px] font-semibold" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 + index * 0.15 }}>
            <span className="grid size-8 place-items-center rounded-lg bg-right-amount text-surface"><Check aria-hidden="true" strokeWidth={3} className="size-5" /></span>{name}
          </motion.li>
        ))}
      </ul>
    </div>
  );
}

function Stamp({ good }: { good: boolean }) {
  const Icon = good ? Check : X;
  return (
    <motion.p className={cn('flex w-fit items-center gap-4 rounded-2xl border-[3px] px-7 py-4 text-[clamp(44px,4.6vw,84px)] leading-none font-extrabold tracking-[-0.02em] [font-stretch:115%]', good ? 'border-right-amount text-right-amount' : 'border-wrong text-wrong')} initial={{ opacity: 0, scale: 1.5, rotate: 0 }} animate={{ opacity: 1, scale: 1, rotate: -3 }} transition={{ delay: 0.45, type: 'spring', stiffness: 380, damping: 22 }}>
      <Icon aria-hidden="true" strokeWidth={3.5} className="size-[0.85em]" /><span className="pt-[0.08em]">{good ? 'PASS' : 'FAIL'}</span>
    </motion.p>
  );
}
