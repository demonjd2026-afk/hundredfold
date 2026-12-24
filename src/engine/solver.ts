import type { SourceLocation } from './types.js';
import { divide, equal, multiply, rational, type Rational, type Unit } from './units.js';

/**
 * A fact about one node. A "sink" is an API that demands a unit, a "target" is a name
 * being given a value, and a "source" is a name or call the value comes from.
 */
export interface Anchor {
  node: string;
  unit: Unit;
  role: 'source' | 'target' | 'sink';
  label: string;
  location: SourceLocation;
  /** Stay silent when this sink has no evidence, instead of reporting "unknown". */
  quiet: boolean;
}

interface Edge { to: string; location: SourceLocation | null }

export interface Contradiction {
  expected: Anchor;
  actual: Anchor;
  /** Interpreted size over true size, or null when the dimensions differ. */
  factor: Rational | null;
  /** Edge locations from the actual fact to the expected one. */
  steps: SourceLocation[];
}

/**
 * Weighted union-find. Each node has an unknown unit size, and a link states an exact
 * ratio between two of them. Facts in one connected set must agree on dimension and size;
 * two that do not are a contradiction.
 */
export class UnitSolver {
  private readonly parent = new Map<string, string>();
  private readonly weight = new Map<string, Rational>();
  private readonly facts = new Map<string, Anchor[]>();
  private readonly edges = new Map<string, Edge[]>();

  /** States size(left) = ratio * size(right). Returns false if it adds nothing new. */
  link(left: string, right: string, ratio: Rational, location: SourceLocation | null): boolean {
    const a = this.find(left);
    const b = this.find(right);
    if (a.root === b.root) return false;
    this.parent.set(a.root, b.root);
    this.weight.set(a.root, divide(multiply(ratio, b.size), a.size));
    this.facts.set(b.root, [...(this.facts.get(b.root) ?? []), ...(this.facts.get(a.root) ?? [])]);
    this.facts.delete(a.root);
    this.edgesOf(left).push({ to: right, location });
    this.edgesOf(right).push({ to: left, location });
    return true;
  }

  anchor(fact: Anchor): void {
    const { root } = this.find(fact.node);
    this.facts.set(root, [...(this.facts.get(root) ?? []), fact]);
  }

  factsAbout(node: string): readonly Anchor[] {
    return this.facts.get(this.find(node).root) ?? [];
  }

  /** size(left) / size(right), when both are in the same connected set. */
  ratio(left: string, right: string): Rational | undefined {
    const a = this.find(left);
    const b = this.find(right);
    return a.root === b.root ? divide(a.size, b.size) : undefined;
  }

  contradictions(): Contradiction[] {
    return [...this.facts.values()].flatMap((facts) => this.conflictsIn(facts));
  }

  private conflictsIn(facts: Anchor[]): Contradiction[] {
    if (facts.every((fact) => this.agree(fact, facts[0]!))) return [];

    // An API that demands a unit is the clearest place to report. Then a named target.
    const fromSinks = this.nearestConflicts(facts.filter((fact) => fact.role === 'sink'));
    if (fromSinks.length) return unique(fromSinks, ({ expected, actual }) => `${key(expected)}|${key(actual)}`);
    const targets = this.nearestConflicts(facts.filter((fact) => fact.role === 'target'));
    const found = targets.length ? targets : this.nearestConflicts([facts.reduce(earlier)]);
    return unique(found.sort((a, b) => a.steps.length - b.steps.length), ({ actual }) => key(actual));
  }

  private nearestConflicts(starts: Anchor[]): Contradiction[] {
    return starts.flatMap((start) => this.nearestConflict(start) ?? []);
  }

  /** Breadth-first from one fact to the closest fact that disagrees with it. */
  private nearestConflict(start: Anchor): Contradiction | undefined {
    const facts = this.factsAbout(start.node);
    const at = new Map<string, Anchor[]>();
    for (const fact of facts) at.set(fact.node, [...(at.get(fact.node) ?? []), fact]);
    const disagrees = facts.filter((fact) => !this.agree(fact, start));
    const wantSink = disagrees.every((fact) => fact.role === 'sink');

    const cameFrom = new Map<string, { node: string; location: SourceLocation | null } | null>([[start.node, null]]);
    const queue = [start.node];
    for (let index = 0; index < queue.length; index++) {
      const node = queue[index]!;
      const actual = at.get(node)?.find((fact) => !this.agree(fact, start) && (wantSink || fact.role !== 'sink'));
      if (actual) return this.explain(start, actual, at, cameFrom);
      for (const edge of this.edges.get(node) ?? []) {
        if (cameFrom.has(edge.to)) continue;
        cameFrom.set(edge.to, { node, location: edge.location });
        queue.push(edge.to);
      }
    }
    return undefined;
  }

  private explain(
    start: Anchor,
    actual: Anchor,
    at: Map<string, Anchor[]>,
    cameFrom: Map<string, { node: string; location: SourceLocation | null } | null>,
  ): Contradiction {
    const steps: SourceLocation[] = [];
    let expected = start;
    for (let node = actual.node; ;) {
      // A name on the way that agrees with the start is closer to the actual mistake.
      const closer = at.get(node)?.find((fact) => fact.role !== 'sink' && fact !== actual && this.agree(fact, start));
      if (closer) { expected = closer; break; }
      const previous = cameFrom.get(node);
      if (!previous) break;
      if (previous.location) steps.push(previous.location);
      node = previous.node;
    }
    const sameDimension = expected.unit.dimension === actual.unit.dimension;
    return { expected, actual, steps, factor: sameDimension ? divide(this.rootSize(expected), this.rootSize(actual)) : null };
  }

  private agree(a: Anchor, b: Anchor): boolean {
    return a.unit.dimension === b.unit.dimension && equal(this.rootSize(a), this.rootSize(b));
  }

  /** The size the root must have for this fact to hold. */
  private rootSize(fact: Anchor): Rational {
    return divide(fact.unit.size, this.find(fact.node).size);
  }

  private find(node: string): { root: string; size: Rational } {
    const parent = this.parent.get(node);
    if (parent === undefined || parent === node) {
      if (parent === undefined) this.parent.set(node, node);
      return { root: node, size: rational(1n) };
    }
    const above = this.find(parent);
    const size = multiply(this.weight.get(node)!, above.size);
    this.parent.set(node, above.root);
    this.weight.set(node, size);
    return { root: above.root, size };
  }

  private edgesOf(node: string): Edge[] {
    let list = this.edges.get(node);
    if (!list) this.edges.set(node, (list = []));
    return list;
  }
}

const key = (fact: Anchor): string => `${fact.node}@${fact.location.line}:${fact.location.column}`;

const earlier = (a: Anchor, b: Anchor): Anchor =>
  b.location.line < a.location.line || (b.location.line === a.location.line && b.location.column < a.location.column) ? b : a;

function unique<T>(items: T[], by: (item: T) => string): T[] {
  const seen = new Set<string>();
  return items.filter((item) => !seen.has(by(item)) && Boolean(seen.add(by(item))));
}
