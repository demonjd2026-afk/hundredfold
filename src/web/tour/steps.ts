export interface TourStep {
  chapter: string;
  /** The `data-tour` name of the element to point at. */
  target: string;
  /** What to light up instead, when a press changes more than the target. */
  light?: string;
  caption: string;
  /** Page to open first, as a hash. */
  page?: string;
  /** Press the element once the caption has been read. */
  press?: boolean;
}

/** The guided demo. Every step points at the real page, and every press uses the real checker. */
export const STEPS: TourStep[] = [
  { chapter: 'The problem', page: '#/', target: 'hero-stage', caption: 'This customer owes ₹499. The code is about to charge ₹49,900.' },
  { chapter: 'The problem', target: 'hero-code', caption: 'One line causes it. The total is already in paise, and this multiplies it by 100 again.' },
  { chapter: 'The problem', target: 'hero-fix', light: 'hero-card', caption: 'Take that extra step out, and watch 99 coins leave.', press: true },
  { chapter: 'The problem', target: 'hero-stage', caption: 'Now the two amounts match.' },

  { chapter: 'The checker', page: '#/demo/razorpay', target: 'editor', caption: 'Here is the same bug inside a full checkout. The code runs fine, so nobody notices.' },
  { chapter: 'The checker', target: 'verdict', caption: 'Hundredfold proves the amount is 100 times too large.' },
  { chapter: 'The checker', target: 'path', caption: 'It shows every step the value took, from the price to the payment.' },
  { chapter: 'The checker', target: 'units', caption: 'Both ends say paise, but the code between them multiplies by 100. Both cannot be true.' },
  { chapter: 'The checker', target: 'fix', light: 'result', caption: 'The fix was already checked. Nothing changes until you approve it.', press: true },
  { chapter: 'The checker', target: 'stage', caption: 'Approved. The customer pays ₹499.' },

  { chapter: 'More mix-ups', target: 'example-stripe', caption: 'It works for dollars and cents too.', press: true },
  { chapter: 'More mix-ups', target: 'stage', caption: 'This time the shop loses out: a $49 order would be charged as 49 cents.' },
  { chapter: 'More mix-ups', target: 'example-timer', caption: 'And it works for time.', press: true },
  { chapter: 'More mix-ups', target: 'stage', caption: 'A 30-minute session would end after 1.8 seconds.' },
  { chapter: 'More mix-ups', target: 'example-correct', caption: 'What about code that is right?', press: true },
  { chapter: 'More mix-ups', target: 'verdict', caption: 'It stays quiet. No false alarm.' },

  { chapter: 'Built with NOVA', page: '#/built', target: 'step-tool', caption: 'NOVA CLI built the command-line version.', press: true },
  { chapter: 'Built with NOVA', target: 'step-panel', caption: 'This is the real prompt, next to what NOVA delivered.' },
  { chapter: 'Built with NOVA', target: 'step-fail', caption: 'Now that tool guards the project. Plant the same bug again.', press: true },
  { chapter: 'Built with NOVA', target: 'step-result', caption: 'NOVA refuses it. The 100 times bug cannot get through.' },

  { chapter: 'Your turn', page: '#/demo', target: 'editor', caption: 'That is Hundredfold. Paste your own code here and try it.' },
];

/** Time to move there and read the caption aloud at an easy pace, in milliseconds. */
export const readingTime = (caption: string): number => 1500 + (caption.split(' ').length / 2.7) * 1000;
