import { motion } from 'motion/react';
import { cn } from '../lib/cn.js';

export interface Line { text: string; kind?: 'command' | 'good' | 'bad' | 'note' }

/** Real command output or prompt text, shown line by line. */
export function Terminal({ title, lines }: { title: string; lines: Line[] }) {
  const pace = Math.min(0.09, 0.9 / lines.length);
  return (
    <figure className="terminal flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border max-lg:max-h-[420px]">
      <figcaption className="flex shrink-0 items-center gap-3 border-b border-(--terminal-line) px-5 py-3 text-(--terminal-muted)"><img src="./icon.svg" alt="" className="size-5" />{title}</figcaption>
      <div tabIndex={0} role="region" aria-label={title} className="min-h-0 flex-1 overflow-auto px-5 py-4 font-mono text-[14.5px] leading-[1.7] whitespace-pre-wrap wrap-anywhere max-sm:text-[12.5px]">
        {lines.map(({ text, kind }, index) => (
          <motion.div
            key={`${index}:${text}`} initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ delay: index * pace, duration: 0.15 }}
            className={cn(kind === 'command' && 'font-semibold not-first:mt-3', kind === 'good' && 'font-semibold text-[#63dba9]', kind === 'bad' && 'font-semibold text-[#ff8271]', kind === 'note' && 'text-(--terminal-muted) not-first:mt-3')}
          >
            {kind === 'command' && <span aria-hidden="true" className="text-[#e8c06c]">$ </span>}{text}
          </motion.div>
        ))}
      </div>
    </figure>
  );
}
