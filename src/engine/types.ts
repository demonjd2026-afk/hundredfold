export type Verdict = 'proven' | 'possible' | 'unknown';

export interface SourceLocation {
  line: number;
  column: number;
  code: string;
}

export interface Finding {
  verdict: Verdict;
  expectedUnit: string;
  actualUnit: string | null;
  /** How many times too large (above 1) or too small (below 1) the value is. */
  errorFactor: number | null;
  /** Steps from the value's origin to the place it is used. */
  path: SourceLocation[];
  message: string;
}

/** One place where the file states a unit, and what states it. */
export interface UnitFact {
  label: string;
  unit: string;
  statedBy: 'name' | 'api';
  location: SourceLocation;
}

export interface AnalysisResult {
  findings: Finding[];
  error?: string;
}
