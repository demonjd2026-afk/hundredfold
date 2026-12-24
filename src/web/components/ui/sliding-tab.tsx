import { motion } from 'motion/react';

/** The highlight behind the selected tab. It slides between tabs that share a `group`. */
export function SlidingHighlight({ group, className }: { group: string; className: string }) {
  return <motion.span aria-hidden="true" layoutId={group} className={`absolute inset-0 -z-10 ${className}`} transition={{ type: 'spring', stiffness: 420, damping: 36 }} />;
}
