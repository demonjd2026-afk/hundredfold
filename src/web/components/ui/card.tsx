import type { LucideIcon } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { cn } from '../../lib/cn.js';

export type Tone = 'green' | 'teal' | 'blue' | 'plum' | 'amber' | 'coral';

/** Fixed order, so neighbouring cards never share a colour. */
export const TONES: Tone[] = ['green', 'amber', 'blue', 'coral', 'teal', 'plum'];

export const toneStyle = (tone: Tone) => ({ '--tone': `var(--tone-${tone})` }) as CSSProperties;

interface Props { tone: Tone; number: number; Icon: LucideIcon; title: string; className?: string; children: ReactNode }

/** A tinted, numbered box. The number says which point it is; the icon says what it is about. */
export function Card({ tone, number, Icon, title, className, children }: Props) {
  return (
    <div className={cn('card group/card', className)} style={toneStyle(tone)}>
      <div className="flex items-center justify-between">
        <span className="tile">{number}</span>
        <Icon aria-hidden="true" strokeWidth={1.6} className="size-7 text-(--tone) transition-transform duration-300 group-hover/card:-translate-y-0.5" />
      </div>
      <h3 className="mt-5 text-[clamp(19px,1.35vw,25px)] leading-[1.18] font-semibold text-balance">{title}</h3>
      <div className="mt-2 text-muted">{children}</div>
    </div>
  );
}
