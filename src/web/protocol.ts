import type { Finding, UnitFact } from '../engine/index.js';
import type { Fix } from '../fix/index.js';

export interface CheckedFinding extends Finding { fix?: Fix }
export interface CheckRequest { id: number; source: string }
export interface CheckResponse { id: number; findings: CheckedFinding[]; units: UnitFact[]; error?: string; milliseconds: number }
