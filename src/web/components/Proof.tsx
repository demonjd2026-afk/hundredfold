import { motion } from 'motion/react';
import { cn } from '../lib/cn';
import { plural, timesText } from '../format';
import type { UnitFact } from '../../engine/index';
import type { CheckedFinding } from '../protocol';

interface Props { finding: CheckedFinding | undefined; units: UnitFact[]; active: number | null; onActive: (index: number | null) => void }

/** The proof for the selected mistake, and every unit the engine read from the file. */
export function Proof({ finding, units, active, onActive }: Props) {
  if (!finding && units.length === 0) return null;
  const onPath = new Set(finding ? [finding.path[0], finding.path.at(-1)].map((step) => `${step!.line}:${step!.column}`) : []);
  return (
    <section aria-label="Proof" className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-flow-col lg:auto-cols-fr lg:grid-cols-none">
      {finding && (
        <div data-tour="path" className="box">
          <h2 className="section-title">How the value got there</h2>
          <p className="mt-2 text-muted">The shortest chain from where the unit is stated to where it breaks. Point at a step to see it in the editor.</p>
          <ol className="relative mt-5" onMouseLeave={() => onActive(null)}>
            <motion.span key={`${finding.message}:${finding.path[0]!.line}`} aria-hidden="true" className="absolute top-5 bottom-5 left-[14px] w-0.5 origin-top bg-linear-to-b from-gold to-wrong" initial={{ scaleY: 0 }} whileInView={{ scaleY: 1 }} viewport={{ once: true }} transition={{ duration: 0.8, ease: 'easeOut' }} />
            {finding.path.map((step, index) => (
              <li key={`${step.line}:${step.column}:${step.code}`} className="relative pl-10">
                <span aria-hidden="true" className={cn('absolute top-2 left-0 grid size-[30px] place-items-center rounded-lg bg-gold pt-0.5 text-[16px] leading-none font-bold text-surface', index === finding.path.length - 1 && 'bg-wrong')}>{index + 1}</span>
                <button
                  type="button" aria-label={`Line ${step.line}: ${step.code}`}
                  className={cn('grid w-full cursor-pointer grid-cols-[62px_minmax(0,1fr)_auto] items-baseline gap-3 rounded-lg px-3 py-2.5 text-left max-sm:grid-cols-[62px_minmax(0,1fr)]', index === active && 'bg-raised')}
                  onMouseEnter={() => onActive(index)} onFocus={() => onActive(index)} onBlur={() => onActive(null)} onClick={() => onActive(index)}
                >
                  <span className="text-muted">Line {step.line}</span>
                  <code className="truncate font-mono text-[14.5px]">{step.code}</code>
                  <span className={cn('font-semibold empty:hidden max-sm:col-start-2', index > 0 && 'text-wrong')}>{note(finding, index)}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      )}
      <div data-tour="units" className="box">
        <h2 className="section-title">Every unit it read in this file</h2>
        <p className="mt-2 text-muted">{explain(finding)}</p>
        {units.length === 0
          ? <p className="mt-5">No name, conversion or API in this file states a unit.</p>
          : (
            <table className="mt-5 w-full table-fixed text-left">
              <thead><tr className="text-muted [&>th]:pb-2 [&>th]:font-normal"><th className="w-[70px] max-sm:w-[48px]">Line</th><th>What states it</th><th className="w-[120px] max-sm:w-[100px]">Unit</th></tr></thead>
              <tbody>
                {units.slice(0, 12).map(({ label, unit, statedBy, location }) => {
                  const marked = onPath.has(`${location.line}:${location.column}`);
                  return (
                    <tr key={`${location.line}:${location.column}:${label}:${unit}`} className={cn('border-t border-line [&>td]:py-2.5', marked && 'bg-wrong/8 font-semibold')}>
                      <td className="pl-2 tabular-nums">{location.line}</td>
                      <td className="pr-3 wrap-anywhere">{statedBy === 'api' ? label : <code className="font-mono text-[14.5px]">{label}</code>}</td>
                      <td>{plural(unit)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        {units.length > 12 && <p className="mt-3 text-muted">And {units.length - 12} more.</p>}
      </div>
    </section>
  );
}

function explain(finding: CheckedFinding | undefined): string {
  if (!finding) return 'All of these agree with each other.';
  const { actualUnit, expectedUnit, errorFactor } = finding;
  if (actualUnit === expectedUnit && errorFactor) {
    const size = Number((errorFactor > 1 ? errorFactor : 1 / errorFactor).toPrecision(6)).toLocaleString('en-US');
    return `Both marked rows say ${plural(expectedUnit)}, but the code between them ${errorFactor > 1 ? 'multiplies' : 'divides'} the value by ${size}.`;
  }
  return 'The marked rows describe the same value, and nothing between them converts it.';
}

function note({ path, actualUnit, expectedUnit, errorFactor }: CheckedFinding, index: number): string {
  if (index === 0 && actualUnit) return `in ${plural(actualUnit)}`;
  if (index < path.length - 1) return '';
  return errorFactor ? timesText(errorFactor) : `needs ${plural(expectedUnit)}`;
}
