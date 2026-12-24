import { useSyncExternalStore } from 'react';
import { readingTime, STEPS } from './steps';

export interface TourState { index: number; paused: boolean; pressing: boolean; problem?: string }

const FIND_LIMIT_MS = 9000;
const TICK_MS = 50;

let state: TourState | undefined;
let run = 0;
let jump: number | undefined;
let expectedPage = '';
const listeners = new Set<() => void>();

function set(next: TourState | undefined) {
  state = next;
  listeners.forEach((listener) => listener());
}

export const useTour = () => useSyncExternalStore((listener) => { listeners.add(listener); return () => listeners.delete(listener); }, () => state);
/** The visible element with this name. Closed tab panels stay in the page, but take no space. */
export const findTarget = (name: string): HTMLElement | null =>
  [...document.querySelectorAll<HTMLElement>(`[data-tour="${name}"]`)].find((element) => element.getClientRects().length > 0) ?? null;

export function stopTour() {
  run++;
  set(undefined);
}

export function togglePause() {
  if (state) set({ ...state, paused: !state.paused });
}

/** Ends the current wait and moves on. Presses are still carried out, because later steps rely on them. */
export function nextStep() {
  if (state) { jump = state.index; set({ ...state, paused: false }); }
}

export async function startTour() {
  const mine = ++run;
  const active = () => mine === run;
  const wait = async (milliseconds: number, index: number) => {
    for (let passed = 0; passed < milliseconds && active() && jump !== index;) {
      await sleep(TICK_MS);
      if (!state?.paused) passed += TICK_MS;
    }
  };

  jump = undefined;
  expectedPage = location.hash;
  for (const [index, step] of STEPS.entries()) {
    if (step.page) {
      expectedPage = step.page;
      if ((location.hash || '#/') !== step.page) location.hash = step.page;
    }
    set({ index, paused: state?.paused ?? false, pressing: false });
    const target = await waitForTarget(step.target, active);
    if (!active()) return;
    if (!target) return set({ index, paused: true, pressing: false, problem: 'This part of the page did not load. Close the demo and try again.' });
    const lit = step.light && findTarget(step.light);
    bringIntoView(lit && roomFor(lit) ? lit : target);
    await wait(readingTime(step.caption), index);
    if (!active()) return;
    if (step.press) {
      set({ index, paused: false, pressing: true });
      await sleep(260);
      if (!active()) return;
      press(findTarget(step.target));
      await sleep(500);
    }
    if (!active()) return;
  }
  stopTour();
}

/** Leaving by hand, such as with a link or the Back button, ends the demo. */
addEventListener('hashchange', () => {
  if (state && (location.hash || '#/') !== expectedPage) stopTour();
});

const sleep = (milliseconds: number) => new Promise<void>((resolve) => { setTimeout(resolve, milliseconds); });

async function waitForTarget(name: string, active: () => boolean): Promise<HTMLElement | undefined> {
  for (let waited = 0; waited < FIND_LIMIT_MS && active(); waited += TICK_MS) {
    const target = findTarget(name);
    if (target && !target.matches(':disabled')) return target;
    await sleep(TICK_MS);
  }
  return undefined;
}

/** Radix tabs answer to mousedown and plain buttons to click, so send both, as a mouse does. */
function press(target: HTMLElement | null) {
  target?.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 }));
  target?.click();
}

const HEADER = 104;
const CAPTION = 210;
const EDGE = 24;

/** Where the caption box goes: beside the target when there is room, otherwise below it. */
export function captionSide(target: HTMLElement): 'left' | 'right' | 'middle' {
  const { left, width } = target.getBoundingClientRect();
  if (innerWidth < 1240 || width > innerWidth * 0.56) return 'middle';
  return left + width / 2 > innerWidth / 2 ? 'left' : 'right';
}

const floorFor = (target: HTMLElement) => innerHeight - (captionSide(target) === 'middle' ? CAPTION : EDGE);
const roomFor = (target: HTMLElement) => target.getBoundingClientRect().height <= floorFor(target) - HEADER;

/** Scrolls as little as possible, so whatever a press changes stays in view. */
function bringIntoView(target: HTMLElement) {
  const { top, bottom } = target.getBoundingClientRect();
  const floor = floorFor(target);
  const distance = top < HEADER || !roomFor(target) ? top - HEADER : Math.max(0, bottom - floor);
  if (Math.abs(distance) > 2) scrollBy({ top: distance, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
}
