import { Braces, GitCompareArrows, ListTree, RefreshCcwDot } from 'lucide-react';
import { Fragment } from 'react';
import { REPOSITORY } from '../links.js';
import type { Check } from '../useCheck.js';
import { AnimatedBeam } from './magic/animated-beam.js';
import { toneStyle, type Tone } from './ui/card.js';

interface Props { check: Check | undefined; tried: number | undefined }

/** The real stages of a check, each with its result for the code in the editor and a link to its source. */
export function Inside({ check, tried }: Props) {
  const ready = check && !check.error;
  const proven = check?.findings.filter(({ verdict }) => verdict === 'proven').length ?? 0;
  const lines = ready ? check.source.trimEnd().split('\n').length : undefined;
  const stages = [
    { name: 'Parse', tone: 'green', Icon: Braces, value: lines, unit: lines === 1 ? 'line read' : 'lines read', file: 'src/engine/scopes.ts', text: 'Babel turns the file into a syntax tree. Each name is tied to the exact variable it refers to, so two variables called total never mix.' },
    { name: 'Collect', tone: 'amber', Icon: ListTree, value: ready ? check.units.length : undefined, unit: check?.units.length === 1 ? 'unit found' : 'units found', file: 'src/engine/constraints.ts', text: 'Names, conversions and API calls each state something about a value. Every sum and assignment links two values together.' },
    { name: 'Solve', tone: 'coral', Icon: GitCompareArrows, value: ready ? proven : undefined, unit: proven === 1 ? 'conflict proven' : 'conflicts proven', file: 'src/engine/solver.ts', text: 'A weighted union-find tracks the exact ratio between linked values as whole-number fractions, so rounding can never cause a false alarm.' },
    { name: 'Re-check', tone: 'blue', Icon: RefreshCcwDot, value: ready ? tried ?? 0 : undefined, unit: tried ? `${tried === 1 ? 'edit' : 'edits'} tried, 1 passed` : 'edits needed', file: 'src/fix/index.ts', text: 'A fix is offered only after the whole edited file goes through the first three stages again and the mistake is gone.' },
  ] satisfies { tone: Tone; [key: string]: unknown }[];
  return (
    <section className="box mt-5">
      <h2 className="section-title">What happens on every check</h2>
      <p className="mt-2 text-muted">These are the real stages, with their results for the code in the editor now. No AI model decides anything here, so the same code always gives the same answer.</p>
      <ol className="mt-6 grid gap-y-4 lg:grid-cols-[minmax(0,1fr)_28px_minmax(0,1fr)_28px_minmax(0,1fr)_28px_minmax(0,1fr)]">
        {stages.map(({ name, tone, Icon, value, unit, file, text }, index) => (
          <Fragment key={name}>
            {index > 0 && <li aria-hidden="true" className="hidden self-center lg:block"><AnimatedBeam delay={index * 0.5} /></li>}
            <li className="card flex flex-col" style={toneStyle(tone)}>
              <div className="flex items-center gap-3"><span className="tile">{index + 1}</span><h3 className="text-[20px] font-semibold">{name}</h3><Icon aria-hidden="true" strokeWidth={1.6} className="ml-auto size-7 text-(--tone)" /></div>
              <p className="mt-5 flex items-baseline gap-2.5"><span className="text-[clamp(44px,3.6vw,68px)] leading-[0.9] font-bold tracking-[-0.04em] text-(--tone) tabular-nums">{value ?? '–'}</span><span className="font-semibold">{unit}</span></p>
              <p className="mt-4 mb-4 text-muted">{text}</p>
              <a className="mt-auto w-fit max-w-full wrap-anywhere font-mono text-[13.5px] underline decoration-(--tone) underline-offset-4" href={`${REPOSITORY}/blob/main/${file}`} target="_blank" rel="noreferrer">{file}</a>
            </li>
          </Fragment>
        ))}
      </ol>
    </section>
  );
}
