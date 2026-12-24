// Adapted from Magic UI's Border Beam (MIT), https://magicui.design
import { motion } from 'motion/react';
import type { CSSProperties } from 'react';

/** One light that travels around the edge of its parent, once each time it is mounted. */
export function BorderBeam({ color, size = 160, duration = 2.4 }: { color: string; size?: number; duration?: number }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-10 rounded-[inherit] border-2 border-transparent mask-[linear-gradient(transparent,transparent),linear-gradient(#000,#000)] mask-intersect [mask-clip:padding-box,border-box]">
      <motion.div
        className="absolute aspect-square bg-linear-to-l from-(--beam) to-transparent motion-reduce:hidden"
        style={{ width: size, offsetPath: `rect(0 auto auto 0 round ${size}px)`, '--beam': color } as CSSProperties}
        initial={{ offsetDistance: '0%', opacity: 1 }}
        animate={{ offsetDistance: '100%', opacity: [1, 1, 0] }}
        transition={{ duration, ease: 'easeInOut' }}
      />
    </div>
  );
}
