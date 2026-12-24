// Adapted from Magic UI's Animated Beam (MIT), https://magicui.design
import { motion, useReducedMotion } from 'motion/react';
import { useId } from 'react';

/** A line with a pulse of light moving along it, from left to right. */
export function AnimatedBeam({ delay = 0 }: { delay?: number }) {
  const id = useId();
  const calm = useReducedMotion();
  return (
    <svg aria-hidden="true" className="h-0.5 w-full" viewBox="0 0 100 2" preserveAspectRatio="none" fill="none">
      <path d="M0 1H100" stroke="var(--line)" strokeWidth="2" />
      {!calm && <path d="M0 1H100.01" stroke={`url(#${id})`} strokeWidth="2" />}
      <defs>
        <motion.linearGradient
          id={id} gradientUnits="userSpaceOnUse" y1="0" y2="0"
          initial={{ x1: '-40%', x2: '0%' }} animate={{ x1: '100%', x2: '140%' }}
          transition={{ duration: 1.4, delay, ease: 'easeInOut', repeat: Infinity, repeatDelay: 2.8 }}
        >
          <stop stopColor="var(--gold)" stopOpacity="0" />
          <stop offset="0.5" stopColor="var(--gold)" />
          <stop offset="1" stopColor="var(--gold)" stopOpacity="0" />
        </motion.linearGradient>
      </defs>
    </svg>
  );
}
