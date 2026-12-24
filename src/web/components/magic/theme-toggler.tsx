// Adapted from Magic UI's Animated Theme Toggler (MIT), https://magicui.design
import { Moon, Sun } from 'lucide-react';
import { useRef } from 'react';
import { flushSync } from 'react-dom';
import { Button } from '../ui/button.js';

interface Props { dark: boolean; onChange: (dark: boolean) => void }

export function ThemeToggler({ dark, onChange }: Props) {
  const button = useRef<HTMLButtonElement>(null);

  function toggle() {
    const apply = () => flushSync(() => onChange(!dark));
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return apply();

    const { top, left, width, height } = button.current!.getBoundingClientRect();
    const [x, y] = [left + width / 2, top + height / 2];
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(apply).ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 450, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' },
      );
    }).catch(() => { /* the theme is already applied; only the reveal was skipped */ });
  }

  const Icon = dark ? Sun : Moon;
  return (
    <Button ref={button} onClick={toggle} aria-label={dark ? 'Use the light theme' : 'Use the dark theme'} className="size-11 rounded-xl p-0">
      <Icon aria-hidden="true" className="size-[18px]" />
    </Button>
  );
}
