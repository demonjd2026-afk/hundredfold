import type { ComponentProps } from 'react';
import { cn } from '../../lib/cn.js';

const LOOKS = {
  primary: 'bg-brand px-5 py-2.5 text-[17px] font-semibold text-on-brand hover:brightness-110 active:scale-[0.98]',
  outline: 'border border-line bg-surface px-3.5 py-1.5 text-ink hover:border-muted hover:bg-raised',
};

const BASE = 'inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg transition disabled:pointer-events-none disabled:opacity-50';

interface Look { look?: keyof typeof LOOKS }

export function LinkButton({ look = 'outline', className, ...props }: ComponentProps<'a'> & Look) {
  return <a className={cn(BASE, LOOKS[look], className)} {...props} />;
}

export function Button({ look = 'outline', className, ...props }: ComponentProps<'button'> & Look) {
  return (
    <button
      type="button"
      className={cn(BASE, LOOKS[look], className)}
      {...props}
    />
  );
}
