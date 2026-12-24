import { parse } from '@babel/parser';
import { buildConstraints } from './constraints.js';
import { provenFinding, unknownFinding } from './explain.js';
import type { AnalysisResult, Finding } from './types.js';

export type { AnalysisResult, Finding, SourceLocation, Verdict } from './types.js';

const MAX_BYTES = 100 * 1024;

export function analyze(source: string): AnalysisResult {
  if (new TextEncoder().encode(source).byteLength > MAX_BYTES) {
    return { findings: [], error: 'Input exceeds the 100 KB limit.' };
  }

  try {
    const ast = parseSource(source);
    if (typeof ast === 'string') return { findings: [], error: ast };

    const { solver, sinks, unsupported } = buildConstraints(ast, source);
    const proven = solver.contradictions().map(provenFinding);
    const unknown = sinks
      .filter((sink) => !sink.quiet && solver.factsAbout(sink.node).every((fact) => fact.role === 'sink' && fact.unit === sink.unit))
      .map((sink) => unknownFinding(sink, sink.unit.name));
    const findings = [...proven, ...unknown, ...unsupported.map((sink) => unknownFinding(sink, null))];
    return { findings: findings.sort(byPosition) };
  } catch (error) {
    if (error instanceof RangeError) return { findings: [], error: 'This code is nested too deeply to analyse.' };
    throw error;
  }
}

function parseSource(source: string) {
  try {
    return parse(source, { sourceType: 'unambiguous', plugins: ['typescript', 'jsx'] }).program;
  } catch (error) {
    if (error instanceof RangeError) throw error;
    return `Syntax error: ${error instanceof Error ? error.message : String(error)}`;
  }
}

function byPosition(a: Finding, b: Finding): number {
  const [left, right] = [a.path.at(-1)!, b.path.at(-1)!];
  return left.line - right.line || left.column - right.column;
}
