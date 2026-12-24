import { ArrowUpRight } from 'lucide-react';

const SOURCES: { used: string; name: string; href: string; licence: string }[] = [
  { used: 'Light beams and theme switch, adapted', name: 'Magic UI', href: 'https://magicui.design', licence: 'MIT' },
  { used: 'Fluted glass', name: 'Paper Shaders', href: 'https://shaders.paper.design', licence: 'Apache 2.0' },
  { used: '3D drawing', name: 'Three.js', href: 'https://threejs.org', licence: 'MIT' },
  { used: '3D inside React', name: 'React Three Fiber', href: 'https://r3f.docs.pmnd.rs', licence: 'MIT' },
  { used: 'Movement', name: 'Motion', href: 'https://motion.dev', licence: 'MIT' },
  { used: 'Rolling amounts', name: 'NumberFlow', href: 'https://number-flow.barvian.me', licence: 'MIT' },
  { used: 'Accessible tabs', name: 'Radix Primitives', href: 'https://www.radix-ui.com', licence: 'MIT' },
  { used: 'Styling', name: 'Tailwind CSS', href: 'https://tailwindcss.com', licence: 'MIT' },
  { used: 'Code editor', name: 'CodeMirror', href: 'https://codemirror.net', licence: 'MIT' },
  { used: 'Icons', name: 'Lucide', href: 'https://lucide.dev', licence: 'ISC' },
  { used: 'Reading code', name: 'Babel', href: 'https://babeljs.io', licence: 'MIT' },
  { used: 'Fonts', name: 'Anek Latin and JetBrains Mono', href: 'https://fontsource.org', licence: 'OFL 1.1' },
];

/** The open source work this project is built on. Only what is really used is listed. */
export function Credits() {
  return (
    <section className="box mt-5">
      <h2 className="section-title">Sources and credits</h2>
      <p className="mt-2 text-muted">The open source work Hundredfold is built on, with its licences.</p>
      <ul className="mt-6 grid gap-x-10 sm:grid-cols-2 xl:grid-cols-3">
        {SOURCES.map(({ used, name, href, licence }) => (
          <li key={name} className="border-t border-line">
            <a href={href} target="_blank" rel="noreferrer" className="group flex items-center justify-between gap-4 py-3.5">
              <span className="min-w-0"><span className="block text-[18px] leading-tight font-semibold underline decoration-transparent underline-offset-4 transition-colors group-hover:decoration-gold">{name}<ArrowUpRight aria-hidden="true" className="ml-1 inline size-4 text-gold" /></span><span className="mt-0.5 block text-muted">{used}</span></span>
              <span className="shrink-0 rounded-md border border-line bg-page px-2.5 py-1 text-[15px] text-muted">{licence}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
