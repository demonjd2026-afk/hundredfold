import { ArrowUpRight, Hammer, Home, Play } from 'lucide-react';
import { cn } from '../lib/cn';
import { REPOSITORY } from '../links';
import type { Route } from '../useRoute';
import { startTour } from '../tour/tour';
import { ThemeToggler } from './magic/theme-toggler';
import { Button, LinkButton } from './ui/button';
import { SlidingHighlight } from './ui/sliding-tab';

const PAGES = [
  { page: 'home', name: 'Overview', href: '#/', Icon: Home },
  { page: 'demo', name: 'Live demo', href: '#/demo', Icon: Play },
  { page: 'built', name: 'How it was built', href: '#/built', Icon: Hammer },
] as const;

interface Props { page: Exclude<Route['page'], 'watch'>; dark: boolean; onDark: (dark: boolean) => void }

export function Header({ page, dark, onDark }: Props) {
  return (
    <header className="sticky top-3 z-30 mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-x-6 gap-y-3 rounded-2xl max-sm:gap-x-2 border border-line bg-surface/80 py-2.5 pr-3 pl-3 shadow-panel backdrop-blur-xl max-[1240px]:static max-[1240px]:grid-cols-[1fr_auto]">
      <a href="#/" className="group flex w-fit items-center gap-3.5 rounded-xl max-[380px]:gap-2.5">
        <img src="./icon.svg" alt="" className="size-12 max-[380px]:size-10 transition-transform duration-300 group-hover:-rotate-6" />
        <span>
          <span className="block text-[25px] leading-none font-bold tracking-[-0.02em] [font-stretch:125%]">Hundredfold</span>
          <span className="mt-1 block text-[15px] leading-none whitespace-nowrap text-muted max-sm:text-[13px] max-[380px]:whitespace-normal">Catches 100× billing bugs before they ship</span>
        </span>
      </a>
      <nav aria-label="Pages" className="isolate flex rounded-xl border border-line bg-page p-1.5 shadow-tabs max-[1240px]:order-last max-[1240px]:col-span-2 max-[1240px]:w-full">
        {PAGES.map(({ page: target, name, href, Icon }) => {
          const current = page === target;
          return (
            <a
              key={target} href={href} aria-current={current ? 'page' : undefined}
              className={cn('relative flex flex-1 items-center justify-center gap-2 rounded-lg px-5 py-2 leading-tight font-medium whitespace-nowrap transition-colors max-sm:px-2', current ? 'text-on-brand' : 'text-muted hover:text-ink')}
            >
              {current && <SlidingHighlight group="page" className="rounded-lg bg-brand shadow-highlight" />}
              <Icon aria-hidden="true" className="size-4 max-sm:hidden" />
              {name}
            </a>
          );
        })}
      </nav>
      <div className="flex items-center gap-2.5 justify-self-end">
        <Button onClick={() => void startTour()} className="h-11 rounded-xl border-gold/60 px-4 py-0 font-semibold max-[1400px]:hidden"><Play aria-hidden="true" className="size-4 text-gold" />Watch the demo</Button>
        <LinkButton href={REPOSITORY} target="_blank" rel="noreferrer" className="h-11 rounded-xl px-4 py-0 max-sm:hidden">GitHub<ArrowUpRight aria-hidden="true" className="size-4 text-gold" /></LinkButton>
        <ThemeToggler dark={dark} onChange={onDark} />
      </div>
    </header>
  );
}
