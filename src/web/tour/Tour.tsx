import { MousePointer2, Pause, Play, SkipForward, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { captionSide, findTarget, nextStep, stopTour, togglePause, useTour, type TourState } from './tour';
import { STEPS } from './steps';

export function Tour() {
  const tour = useTour();
  return <AnimatePresence>{tour && <Playing key="tour" {...tour} />}</AnimatePresence>;
}

function Playing({ index, paused, pressing, problem }: TourState) {
  const shade = useRef<HTMLDivElement>(null);
  const light = useRef<HTMLDivElement>(null);
  const pointer = useRef<HTMLDivElement>(null);
  const caption = useRef<HTMLDivElement>(null);
  const step = STEPS[index]!;

  // Follow the target every frame, because the page scrolls and changes underneath.
  useEffect(() => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const now = { x: innerWidth / 2 - 100, y: innerHeight / 2 - 60, w: 200, h: 120, px: innerWidth / 2, py: innerHeight / 2 };
    let last = performance.now();
    let frame = requestAnimationFrame(function follow(time) {
      const { target: name, light: lightName } = STEPS[current.current]!;
      const target = findTarget(name);
      const lit = findTarget(lightName ?? name);
      if (target && lit) {
        const { left, top, width, height } = lit.getBoundingClientRect();
        const at = target.getBoundingClientRect();
        const goal = { x: left - 8, y: top - 8, w: width + 16, h: height + 16, px: at.left + at.width * 0.72, py: at.top + at.height * 0.72 };
        const share = calm ? 1 : 1 - Math.exp(-(time - last) / 110);
        for (const key of Object.keys(goal) as (keyof typeof goal)[]) now[key] += (goal[key] - now[key]) * share;
        Object.assign(light.current!.style, { transform: `translate(${now.x}px, ${now.y}px)`, width: `${now.w}px`, height: `${now.h}px` });
        shade.current!.style.clipPath = around(now);
        caption.current!.dataset.side = captionSide(lit);
        pointer.current!.style.transform = `translate(${now.px}px, ${now.py}px)`;
      }
      last = time;
      frame = requestAnimationFrame(follow);
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  const current = useRef(index);
  current.current = index;

  useEffect(() => {
    const keys = (event: KeyboardEvent) => {
      if (event.key === 'Escape') stopTour();
      else if (event.key === 'ArrowRight') nextStep();
    };
    addEventListener('keydown', keys);
    return () => removeEventListener('keydown', keys);
  }, []);

  return (
    <motion.div className="fixed inset-0 z-50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
      <div ref={shade} aria-hidden="true" className="absolute inset-0 bg-[#04100bb8]" />
      <div ref={light} aria-hidden="true" className="absolute top-0 left-0 rounded-[20px] outline-2 outline-offset-2 outline-[#e8c06c]" />
      <div ref={pointer} aria-hidden="true" className="absolute top-0 left-0">
        {pressing && <motion.span className="absolute -top-5 -left-5 size-10 rounded-full border-[3px] border-[#e8c06c]" initial={{ scale: 0.3, opacity: 1 }} animate={{ scale: 1.9, opacity: 0 }} transition={{ duration: 0.6 }} />}
        <MousePointer2 strokeWidth={1.5} className={cn('size-8 fill-[#fff6df] text-[#0b3528] drop-shadow-[0_4px_8px_#00000080] transition-transform duration-150', pressing && 'scale-75')} />
      </div>

      <div ref={caption} role="dialog" aria-label="Guided demo" className="absolute bottom-6 left-1/2 w-[min(600px,calc(100vw-24px))] -translate-x-1/2 overflow-hidden transition-[left,translate] duration-600 ease-in-out data-[side=left]:left-6 data-[side=left]:translate-x-0 data-[side=right]:left-[calc(100%-24px)] data-[side=right]:-translate-x-full rounded-2xl border border-[#e8c06c]/45 bg-[#081712] text-[#fff6df] shadow-[0_24px_70px_-12px_#000000cc] max-sm:bottom-3">
        <div className="flex items-start gap-5 px-6 pt-5 pb-4 max-sm:gap-3 max-sm:px-4 max-sm:pt-4">
          <div className="min-w-0 flex-1">
            <p className="text-[#e8c06c]">{step.chapter}</p>
            <p aria-live="polite" className="mt-0.5 min-h-[2.5em] text-[21px] leading-tight font-medium text-balance max-sm:min-h-[3.75em] max-sm:text-[18px]">{problem ?? step.caption}</p>
          </div>
          <div className="flex shrink-0 gap-2">
            <Control name={paused ? 'Continue' : 'Pause'} onClick={togglePause}>{paused ? <Play className="size-5" /> : <Pause className="size-5" />}</Control>
            <Control name="Next step" onClick={nextStep}><SkipForward className="size-5" /></Control>
            <Control name="End the demo" onClick={stopTour}><X className="size-5" /></Control>
          </div>
        </div>
        <div aria-hidden="true" className="flex gap-[3px] px-6 pb-4 max-sm:px-4">
          {STEPS.map(({ target, chapter }, position) => (
            <i key={`${position}:${target}`} className={cn('h-2.5 flex-1 rounded-[2px] transition-colors duration-300', position <= index ? 'bg-[#e8c06c]' : 'bg-[#e8c06c]/20', position === 0 && 'bg-[#fff6df]', position > 0 && STEPS[position - 1]!.chapter !== chapter && 'ml-2')} />
          ))}
        </div>
      </div>
    </motion.div>
  );
}

/** The whole screen with a rounded hole. A very wide shadow looks the same, but needs far more memory. */
function around({ x, y, w, h }: { x: number; y: number; w: number; h: number }): string {
  const r = Math.min(20, w / 2, h / 2);
  const corner = `a${r} ${r} 0 0 1`;
  return `path(evenodd, "M0 0H${innerWidth}V${innerHeight}H0Z M${x + r} ${y}h${w - 2 * r}${corner} ${r} ${r}v${h - 2 * r}${corner} ${-r} ${r}h${2 * r - w}${corner} ${-r} ${-r}v${2 * r - h}${corner} ${r} ${-r}Z")`;
}

function Control({ name, onClick, children }: { name: string; onClick: () => void; children: ReactNode }) {
  return <button type="button" aria-label={name} title={name} onClick={onClick} className="grid size-11 cursor-pointer place-items-center rounded-xl border border-[#fff6df]/20 transition-colors hover:border-[#e8c06c] hover:bg-[#e8c06c]/15 max-sm:size-10">{children}</button>;
}
