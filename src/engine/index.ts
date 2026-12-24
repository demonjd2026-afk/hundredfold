import { parse } from '@babel/parser';
import { buildConstraints } from './constraints.js';
import { provenFinding, unknownFinding } from './explain.js';
import type { AnalysisResult, Finding, UnitFact } from './types.js';

export type { AnalysisResult, Finding, SourceLocation, UnitFact, Verdict } from './types.js';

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

/** Lists every unit the engine read from this file, in reading order. */
export function readUnits(source: string): UnitFact[] {
  if (new TextEncoder().encode(source).byteLength > MAX_BYTES) return [];
  try {
    const ast = parseSource(source);
    if (typeof ast === 'string') return [];
    const seen = new Set<string>();
    return buildConstraints(ast, source).solver.allFacts()
      .map(({ label, unit, role, location }): UnitFact => ({ label, unit: unit.name, statedBy: role === 'sink' ? 'api' : 'name', location }))
      .filter(({ label, unit, location }) => {
        const id = `${location.line}:${label}:${unit}`;
        return !seen.has(id) && Boolean(seen.add(id));
      })
      .sort((a, b) => a.location.line - b.location.line || a.location.column - b.location.column);
  } catch (error) {
    if (error instanceof RangeError) return [];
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
