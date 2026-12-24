import { Credits } from '../components/Credits';
import { Parts } from '../components/Parts';
import { Walkthrough } from '../components/Walkthrough';

export default function Built() {
  return (
    <>
      <div className="box mt-5 grid items-end gap-x-14 gap-y-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <h1 className="text-[clamp(34px,3.9vw,84px)] leading-[1.01] font-bold tracking-[-0.03em] text-balance">NOVA helped build the checker. Now the checker guards NOVA.</h1>
        <p className="max-w-[52ch] pb-1 text-[clamp(18px,1.3vw,25px)] leading-[1.42] text-muted">NOVA CLI wrote the first engines and the command-line tool. That tool is now one of NOVA’s required checks, so work with a proven unit mistake cannot pass.</p>
      </div>
      <Walkthrough />
      <Parts />
      <Credits />
    </>
  );
}
