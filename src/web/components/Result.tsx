import { Check, ChevronLeft, ChevronRight, Undo2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { quantityOf, type Quantity } from '../format';
import type { Fix } from '../../fix/index';
import type { CheckedFinding } from '../protocol';
import type { Check as CheckResult } from '../useCheck';
import { BorderBeam } from './magic/border-beam';
import { Stage } from './Stage';
import { Button } from './ui/button';

export interface Applied { fix: Fix; source: string; quantity: Quantity; factor: number }

interface Props {
  check: CheckResult | undefined;
  current: boolean;
  proven: CheckedFinding[];
  index: number;
  applied: Applied | undefined;
  amounts: Record<Quantity, number>;
  dark: boolean;
  onIndex: (index: number) => void;
  onAmount: (quantity: Quantity, amount: number) => void;
  onApply: () => void;
  onUndo: () => void;
}

export function Result({ check, current, proven, index, applied, amounts, dark, onIndex, onAmount, onApply, onUndo }: Props) {
  const finding = proven[index];
  const quantity = finding ? quantityOf(finding.expectedUnit) : applied?.quantity;
  const factor = finding ? finding.errorFactor : applied && check && !check.error ? 1 : null;

  return (
    <div data-tour="result" className="relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-panel">
      {applied && !finding && <BorderBeam key={applied.source} color="var(--right)" />}
      <div data-tour="verdict" className="flex min-h-[100px] shrink-0 items-start justify-between gap-5 px-6 pt-5 pb-4 max-sm:px-4">
        <div role="status" className="min-w-0">
          <h2 className="text-[25px] leading-[1.18] font-semibold tracking-[-0.01em] text-balance wrap-anywhere max-sm:text-[22px]">{headline(check, finding, applied)}</h2>
          <p className="mt-1 text-muted">{summary(check, proven.length)}</p>
        </div>
        {proven.length > 1 && (
          <div className="flex shrink-0 items-center gap-1.5">
            <Button aria-label="Previous mistake" className="size-9 p-0" onClick={() => onIndex((index - 1 + proven.length) % proven.length)}><ChevronLeft className="size-4" /></Button>
            <span className="px-1 whitespace-nowrap tabular-nums">{index + 1} of {proven.length}</span>
            <Button aria-label="Next mistake" className="size-9 p-0" onClick={() => onIndex((index + 1) % proven.length)}><ChevronRight className="size-4" /></Button>
          </div>
        )}
      </div>

      {quantity && factor !== null
        ? <Stage tour="stage" factor={factor} previousFactor={finding ? factor : applied?.factor ?? 1} quantity={quantity} amount={amounts[quantity]} dark={dark} onAmount={(amount) => onAmount(quantity, amount)} />
        : <NothingToCompare finding={finding} check={check} />}

      <AnimatePresence mode="popLayout" initial={false}>
        {finding?.fix && (
          <motion.section key="fix" layout="position" aria-label="Suggested fix" className="grid shrink-0 gap-3.5 border-t border-line px-6 py-4 max-sm:px-4" exit={{ opacity: 0 }}>
            <div className="grid min-w-0 font-mono text-[14.5px] leading-7">
              <code className="rounded-t-md bg-wrong/10 px-3 whitespace-pre-wrap wrap-anywhere text-wrong"><span aria-label="Remove">- </span>{finding.fix.before}</code>
              <code className="rounded-b-md bg-right-amount/12 px-3 whitespace-pre-wrap wrap-anywhere text-right-amount"><span aria-label="Add">+ </span>{finding.fix.after}</code>
            </div>
            <div className="flex items-center gap-4 max-sm:flex-col max-sm:items-start max-sm:gap-2.5">
              <Button data-tour="fix" look="primary" disabled={!current} onClick={onApply}>{finding.fix.title}</Button>
              <p className="leading-snug text-muted">Changes line {finding.fix.line}. The edited file was checked again and this mistake is gone. Nothing changes until you press the button.</p>
            </div>
          </motion.section>
        )}
        {!finding && applied && (
          <motion.section key="applied" aria-label="Applied fix" className="flex items-center justify-between gap-4 border-t border-line px-6 py-4 max-sm:px-4" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <p className="flex items-center gap-2.5"><Check aria-hidden="true" className="size-5 shrink-0 text-right-amount" />You applied “{applied.fix.title}” on line {applied.fix.line}.</p>
            <Button onClick={onUndo}><Undo2 aria-hidden="true" className="size-4" />Undo</Button>
          </motion.section>
        )}
      </AnimatePresence>
      {finding && !finding.fix && <p className="border-t border-line px-6 py-4 max-sm:px-4">No single edit passes the check here, so Hundredfold leaves this one to you.</p>}
    </div>
  );
}

function NothingToCompare({ finding, check }: { finding: CheckedFinding | undefined; check: CheckResult | undefined }) {
  const unknown = check?.findings.filter(({ verdict }) => verdict === 'unknown') ?? [];
  if (finding) return <p className="flex-1 px-6 max-sm:px-4">There is no exchange rate in this code, so Hundredfold does not guess what the amount should be.</p>;
  if (!check || check.error) return <div className="flex-1" />;
  if (unknown.length > 0) {
    return (
      <div className="flex-1 px-6 pb-5 max-sm:px-4">
        <h3 className="font-semibold">Could not be proven either way</h3>
        <ul className="mt-1">{unknown.map(({ path: [at], message }) => <li key={`${at!.line}:${at!.column}`} className="border-t border-line py-2.5"><span className="font-semibold">Line {at!.line}.</span> {message}</li>)}</ul>
      </div>
    );
  }
  return (
    <div className="flex-1 px-6 pb-5 max-sm:px-4">
      <h3 className="font-semibold">Where it reads units from</h3>
      <dl className="mt-1 [&>div]:grid [&>div]:grid-cols-[108px_minmax(0,1fr)] [&>div]:gap-3 [&>div]:border-t [&>div]:border-line [&>div]:py-3 [&_code]:font-mono [&_code]:text-[0.87em] [&_code]:whitespace-nowrap [&_dt]:font-semibold">
        <div><dt>Names</dt><dd><code>pricePaise</code> is paise, <code>delayMs</code> is milliseconds</dd></div>
        <div><dt>Conversions</dt><dd><code>* 100</code> turns rupees into paise, <code>/ 1000</code> turns milliseconds into seconds</dd></div>
        <div><dt>APIs</dt><dd>Razorpay takes paise, Stripe takes cents for US dollars, <code>setTimeout</code> takes milliseconds</dd></div>
      </dl>
      <p className="mt-2 text-muted">It reports a mistake only when two of these disagree. Try multiplying an amount by 100 in the editor.</p>
    </div>
  );
}

function headline(check: CheckResult | undefined, finding: CheckedFinding | undefined, applied: Applied | undefined): string {
  if (!check) return 'Checking this code';
  if (check.error) return check.error;
  if (finding) return finding.message;
  return applied ? 'Fixed. The two amounts now match.' : 'No unit mistake can be proven in this code.';
}

function summary(check: CheckResult | undefined, proven: number): string {
  if (!check) return '';
  if (check.error) return 'Nothing was checked.';
  const time = check.milliseconds < 1 ? 'under 1 ms' : `${Math.round(check.milliseconds)} ms`;
  if (proven > 0) return `${proven === 1 ? 'One mistake' : `${proven} mistakes`} proven in ${time}`;
  return check.findings.length > 0 ? `Checked in ${time}` : `Every unit it could trace agrees. Checked in ${time}`;
}
