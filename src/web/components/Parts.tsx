import { AppWindow, Boxes, Cpu, Lock, MonitorPlay, ShieldCheck, Sparkles, TerminalSquare, type LucideIcon } from 'lucide-react';
import { AnimatedBeam } from './magic/animated-beam.js';
import { Card, toneStyle, type Tone } from './ui/card.js';

const TOOLS: { tone: Tone; Icon: LucideIcon; name: string; tools: [string, string][] }[] = [
  { tone: 'plum', Icon: ShieldCheck, name: 'Build and checks', tools: [
    ['NOVA CLI 1.0.23', 'Built the command line, runs the gate'], ['Vitest', 'Runs every test'], ['Vite', 'Builds the site'], ['tsx', 'Runs the command line'],
  ] },
  { tone: 'teal', Icon: Cpu, name: 'Engine', tools: [
    ['TypeScript', 'Strict types throughout'], ['Babel parser', 'Reads code without running it'], ['BigInt', 'Keeps every ratio exact'], ['Web worker', 'Lets a slow check be stopped'],
  ] },
  { tone: 'green', Icon: AppWindow, name: 'Interface', tools: [
    ['React', 'Draws every page'], ['Tailwind CSS', 'Styles both themes'], ['Radix', 'Tabs that work by keyboard'], ['CodeMirror', 'The code editor'],
  ] },
  { tone: 'amber', Icon: Sparkles, name: 'Motion and 3D', tools: [
    ['React Three Fiber', 'The gold coins'], ['Motion and Magic UI', 'Movement and light beams'], ['Paper Shaders', 'The fluted glass'], ['NumberFlow', 'Amounts that roll over'],
  ] },
];

/** What the project is made of, starting with the one idea that makes it work. */
export function Parts() {
  return (
    <section className="box mt-5">
      <h2 className="section-title">What it is made of</h2>
      <p className="mt-2 text-muted">Four parts. The first is the idea that makes the rest possible.</p>
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <div className="card lg:col-span-3" style={toneStyle('coral')}>
          <div className="flex items-center gap-4"><span className="tile">1</span><h3 className="text-[clamp(22px,1.7vw,32px)] leading-tight font-semibold">A solver that treats units like an equation</h3><Boxes aria-hidden="true" strokeWidth={1.6} className="ml-auto size-7 shrink-0 text-(--tone)" /></div>
          <div className="mt-6 grid items-center gap-3 md:grid-cols-[minmax(0,1fr)_110px_minmax(0,1fr)_110px_minmax(0,1fr)]">
            <Value name="unitPricePaise" fact="The name says paise" />
            <Link text="same size" />
            <Value name="total" fact="A sum, so still paise" />
            <Link text="× 100" strong />
            <Value name="amount" fact="Razorpay wants paise" />
          </div>
          <p className="mt-6 max-w-[95ch] text-[18px] leading-normal">Both ends say paise, but the path between them multiplies by 100. Both cannot be true, so this is a proven mistake and not a guess. The ratios are exact fractions, held in a weighted union-find.</p>
        </div>
        <Card tone="green" number={2} Icon={TerminalSquare} title="A command-line tool that can say no">Built with NOVA CLI. It exits with 1 when a mistake is proven, so NOVA or any build system can block the change.</Card>
        <Card tone="blue" number={3} Icon={Lock} title="A page that cannot leak your code">There is no server, no account and no API key. The page’s security policy blocks it from sending your code anywhere.</Card>
        <Card tone="amber" number={4} Icon={MonitorPlay} title="A picture you understand in a second">One coin beside a hundred, drawn to the same scale. The amounts and coins come from the size of the mistake the engine found.</Card>
      </div>
      <h3 className="mt-9 text-[clamp(21px,1.6vw,30px)] font-semibold">Every tool, and its job</h3>
      <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {TOOLS.map(({ tone, Icon, name, tools }) => (
          <div key={name} className="card" style={toneStyle(tone)}>
            <h4 className="flex items-center gap-3 text-[20px] font-semibold"><span className="tile pt-0!"><Icon aria-hidden="true" strokeWidth={2} className="size-5" /></span>{name}</h4>
            <dl className="mt-4">
              {tools.map(([tool, job]) => (
                <div key={tool} className="border-t border-(--tone)/25 py-2.5 last:pb-0"><dt className="text-[18px] leading-tight font-semibold">{tool}</dt><dd className="mt-0.5 text-muted">{job}</dd></div>
              ))}
            </dl>
          </div>
        ))}
      </div>
    </section>
  );
}

function Value({ name, fact }: { name: string; fact: string }) {
  return <div className="rounded-xl border border-(--tone)/35 bg-surface px-5 py-4 text-center"><code className="font-mono text-[18px] font-semibold wrap-anywhere">{name}</code><p className="mt-1 text-muted">{fact}</p></div>;
}

function Link({ text, strong }: { text: string; strong?: boolean }) {
  return <div className="text-center"><p className={strong ? 'text-[24px] leading-none font-bold text-(--tone)' : 'leading-none text-muted'}>{text}</p><div className="mt-2.5 max-md:hidden"><AnimatedBeam delay={strong ? 0.7 : 0} /></div></div>;
}
