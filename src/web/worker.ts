import { analyze, readUnits } from '../engine/index.js';
import { suggestFix } from '../fix/index.js';
import type { CheckRequest, CheckResponse } from './protocol.js';

const MAX_FIXES = 8;

self.onmessage = ({ data }: MessageEvent<CheckRequest>) => {
  const started = performance.now();
  let response: CheckResponse;
  try {
    const { findings, error } = analyze(data.source);
    const milliseconds = performance.now() - started;
    const checked = findings.map((finding, index) => ({ ...finding, fix: index < MAX_FIXES ? suggestFix(data.source, finding) : undefined }));
    response = { id: data.id, findings: checked, units: error ? [] : readUnits(data.source), error, milliseconds };
  } catch {
    response = { id: data.id, findings: [], units: [], error: 'Hundredfold could not read this code.', milliseconds: 0 };
  }
  self.postMessage(response);
};
