import { analyze } from '../src/engine/index';
import { cases } from './cases';

/** 95% Wilson interval, which stays sensible for small counts. */
function wilson(hits: number, total: number): string {
  const z = 1.96;
  const share = hits / total;
  const middle = share + z ** 2 / (2 * total);
  const spread = z * Math.sqrt((share * (1 - share)) / total + z ** 2 / (4 * total ** 2));
  const [low, high] = [middle - spread, middle + spread].map((value) => Math.round((100 * value) / (1 + z ** 2 / total)));
  return `${hits} of ${total} (${Math.round(100 * share)}%, 95% interval ${low} to ${high}%)`;
}

const proven = (code: string) => analyze(code).findings.some(({ verdict }) => verdict === 'proven');

const results = cases.map(({ name, group, code, from, to }) => {
  if (code.split(from).length !== 2) throw new Error(`"${name}": the planted text must appear exactly once.`);
  const broken = code.replace(from, () => to);
  for (const source of [code, broken]) if (analyze(source).error) throw new Error(`"${name}" does not parse.`);
  return { name, group, found: proven(broken), falseAlarm: proven(code) };
});

for (const group of ['money', 'time', 'hidden'] as const) {
  const members = results.filter((result) => result.group === group);
  console.log(`${group.padEnd(8)} found ${members.filter(({ found }) => found).length} of ${members.length}`);
}
console.log(`\nMistakes found:  ${wilson(results.filter(({ found }) => found).length, results.length)}`);
console.log(`False alarms:    ${wilson(results.filter(({ falseAlarm }) => falseAlarm).length, results.length)}`);
console.log(`\nMissed:       ${results.filter(({ found }) => !found).map(({ name }) => name).join(', ') || 'none'}`);
console.log(`False alarms: ${results.filter(({ falseAlarm }) => falseAlarm).map(({ name }) => name).join(', ') || 'none'}`);
