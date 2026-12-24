import { useEffect, useRef, useState } from 'react';
import type { CheckRequest, CheckResponse } from './protocol';

const TIME_LIMIT_MS = 2000;
const TYPING_PAUSE_MS = 180;

export interface Check extends Omit<CheckResponse, 'id'> { source: string }

/** Checks the source in a worker, and stops the worker if one check takes too long. */
export function useCheck(source: string): Check | undefined {
  const [check, setCheck] = useState<Check>();
  const worker = useRef<Worker | undefined>(undefined);
  const latest = useRef(0);

  useEffect(() => () => { worker.current?.terminate(); worker.current = undefined; }, []);

  useEffect(() => {
    const id = ++latest.current;
    let limit: ReturnType<typeof setTimeout> | undefined;
    const pause = setTimeout(() => {
      try {
        worker.current ??= new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
      } catch { // A sandboxed frame does not allow workers.
        setCheck({ source, findings: [], units: [], error: 'This browser window does not allow the checker to run. Open the site in its own tab.', milliseconds: 0 });
        return;
      }
      const current = worker.current;
      const fail = (error: string) => {
        current.terminate();
        if (worker.current === current) worker.current = undefined;
        setCheck({ source, findings: [], units: [], error, milliseconds: 0 });
      };
      limit = setTimeout(() => fail('This check took more than 2 seconds, so it was stopped. Try a smaller file.'), TIME_LIMIT_MS);
      current.onerror = () => { clearTimeout(limit); fail('The checker stopped unexpectedly. Edit the code to run it again.'); };
      current.onmessage = ({ data }: MessageEvent<CheckResponse>) => {
        if (data.id !== latest.current) return;
        clearTimeout(limit);
        setCheck({ source, findings: data.findings, units: data.units, error: data.error, milliseconds: data.milliseconds });
      };
      current.postMessage({ id, source } satisfies CheckRequest);
    }, latest.current === 1 ? 0 : TYPING_PAUSE_MS);
    return () => { clearTimeout(pause); clearTimeout(limit); };
  }, [source]);

  return check;
}
