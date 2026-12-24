import { parse } from '@babel/parser';
import { analyze } from '../engine/index.js';
import type { Finding, SourceLocation } from '../engine/index.js';
import { equal, parseDecimal, rational } from '../engine/units.js';

/** One text edit. Offsets are UTF-16 positions in the original source. */
export interface Fix {
  start: number;
  end: number;
  replacement: string;
  /** Short instruction such as "Remove * 100". */
  title: string;
  line: number;
  /** The affected line before and after the edit. */
  before: string;
  after: string;
  fixed: string;
  /** How many edits were checked before this one passed, including it. */
  tried: number;
}

interface Node { type: string; start: number; end: number; loc: { start: { line: number; column: number } }; [key: string]: unknown }
interface Edit { start: number; end: number; replacement: string; title: string }

const MAX_ATTEMPTS = 24;
const TIME = new Set(['millisecond', 'second', 'minute']);
const SCALE = { '*': '/', '/': '*' } as const;

/**
 * Finds one small edit that corrects a proven scale mistake. An edit is returned only
 * after the engine has re-read the whole edited file: the finding must be gone and
 * nothing new may be proven wrong. Returns undefined when no edit passes that check.
 */
export function suggestFix(source: string, finding: Finding): Fix | undefined {
  if (finding.verdict !== 'proven' || !finding.errorFactor) return undefined;
  const program = parseProgram(source);
  if (!program) return undefined;

  const before = provenIn(source);
  if (before === undefined) return undefined;
  const edits = candidates(source, program, finding);
  for (const [index, edit] of edits.slice(0, MAX_ATTEMPTS).entries()) {
    const fixed = source.slice(0, edit.start) + edit.replacement + source.slice(edit.end);
    const after = provenIn(fixed);
    if (after !== undefined && after < before) return describe(source, fixed, edit, index + 1);
  }
  return undefined;
}

function provenIn(source: string): number | undefined {
  const { findings, error } = analyze(source);
  return error ? undefined : findings.filter(({ verdict }) => verdict === 'proven').length;
}

function candidates(source: string, program: Node, finding: Finding): Edit[] {
  const { path, errorFactor } = finding as { path: SourceLocation[]; errorFactor: number };
  // 19.99 * 100 is 1998.9999999999998, and payment APIs only take whole paise or cents.
  const roundsMoney = errorFactor < 1 && !TIME.has(finding.expectedUnit);
  const tooLarge = errorFactor > 1;
  const factor = Number((tooLarge ? errorFactor : 1 / errorFactor).toPrecision(12));
  if (!Number.isSafeInteger(factor)) return [];
  const extra = tooLarge ? '*' : '/';
  const lines = new Set(path.map(({ line }) => line));
  const removals: Edit[] = [];
  const wraps = new Map<string, Node>();

  walk(program, (node, parent) => {
    const at = `${node.loc.start.line}:${node.loc.start.column}`;
    if (node.type === 'BinaryExpression' && node.operator === extra && lines.has(node.loc.start.line)) {
      const [left, right] = [node.left as Node, node.right as Node];
      const kept = isLiteral(right, factor) ? left : extra === '*' && isLiteral(left, factor) ? right : undefined;
      if (kept) {
        removals.push({ start: node.start, end: node.end, replacement: source.slice(kept.start, kept.end), title: `Remove ${extra} ${factor}` });
      }
    }
    if (isValue(node, parent)) {
      const known = wraps.get(at);
      if (!known || node.end - node.start > known.end - known.start) wraps.set(at, node);
    }
  });

  const operator = SCALE[extra];
  const conversions = [...path].reverse().flatMap((step): Edit[] => {
    const node = wraps.get(`${step.line}:${step.column}`);
    if (!node) return [];
    const text = source.slice(node.start, node.end);
    const operand = isSimple(node) ? text : `(${text})`;
    const converted = `${operand} ${operator} ${factor}`;
    return [{ start: node.start, end: node.end, replacement: roundsMoney ? `Math.round(${converted})` : converted, title: `${operator === '*' ? 'Multiply' : 'Divide'} by ${factor}` }];
  });
  return [...removals, ...conversions];
}

function isLiteral(node: Node, value: number): boolean {
  if (node.type !== 'NumericLiteral') return false;
  const raw = (node.extra as { raw?: string } | undefined)?.raw ?? String(node.value);
  const parsed = parseDecimal(raw);
  return parsed !== undefined && equal(parsed, rational(BigInt(value)));
}

const SIMPLE = new Set(['Identifier', 'MemberExpression', 'OptionalMemberExpression', 'CallExpression', 'NumericLiteral']);
const VALUES = new Set([...SIMPLE, 'BinaryExpression', 'ConditionalExpression', 'LogicalExpression', 'UnaryExpression']);
const isSimple = (node: Node): boolean => SIMPLE.has(node.type);

/** True where an expression is read, so that wrapping it in a conversion is valid code. */
function isValue(node: Node, parent: Node | undefined): boolean {
  if (!VALUES.has(node.type) || !parent) return false;
  switch (parent.type) {
    case 'VariableDeclarator': return parent.init === node;
    case 'AssignmentExpression': return parent.right === node;
    case 'ObjectProperty': return parent.value === node && !parent.shorthand;
    case 'CallExpression':
    case 'NewExpression': return (parent.arguments as Node[]).includes(node);
    case 'ReturnStatement': return true;
    case 'ArrowFunctionExpression': return parent.body === node;
    default: return false;
  }
}

function walk(root: Node, visit: (node: Node, parent: Node | undefined) => void): void {
  const stack: [Node, Node | undefined][] = [[root, undefined]];
  while (stack.length > 0) {
    const [node, parent] = stack.pop()!;
    visit(node, parent);
    for (const [key, value] of Object.entries(node)) {
      if (key === 'loc' || key === 'extra' || key.endsWith('Comments')) continue;
      for (const child of Array.isArray(value) ? value : [value]) {
        if (child && typeof child === 'object' && typeof (child as Node).type === 'string') stack.push([child as Node, node]);
      }
    }
  }
}

function parseProgram(source: string): Node | undefined {
  try {
    return parse(source, { sourceType: 'unambiguous', plugins: ['typescript', 'jsx'] }).program as unknown as Node;
  } catch {
    return undefined;
  }
}

function describe(source: string, fixed: string, edit: Edit, tried: number): Fix {
  const line = source.slice(0, edit.start).split('\n').length;
  const lineOf = (text: string) => text.split('\n')[line - 1]!.trim();
  return { ...edit, line, before: lineOf(source), after: lineOf(fixed), fixed, tried };
}
