import type { Node } from '@babel/types';
import { looksLikeCount, looksLikePercent, unitFromFunctionName, unitFromName } from './names.js';
import { resolveScopes, type Binding } from './scopes.js';
import { UnitSolver, type Anchor } from './solver.js';
import type { SourceLocation } from './types.js';
import { divide, equal, multiply, parseDecimal, rational, units, type Rational } from './units.js';

// Babel's node types are a large union; the checks on `type` below keep access honest.
type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

interface Product { id: string; node: Any; over: Any[]; under: Any[]; times: Rational[]; dividedBy: Rational[] }
interface Call { id: string; node: Any; fn: Any; linked: Set<number> }

export interface ConstraintModel {
  solver: UnitSolver;
  sinks: Anchor[];
  /** Sinks whose expected unit cannot be known, such as an unsupported currency. */
  unsupported: Array<Pick<Anchor, 'label' | 'location'>>;
}

const ONE = rational(1n);
const HUNDRED = rational(100n);
const HUNDREDTH = rational(1n, 100n);
const CONVERSIONS: Readonly<Record<string, Rational[]>> = {
  INR: [HUNDRED],
  USD: [HUNDRED],
  time: [rational(60n), rational(1000n), rational(60000n)],
};

const FUNCTIONS = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression', 'ObjectMethod', 'ClassMethod', 'ClassPrivateMethod']);
const WRAPPERS = new Set(['ParenthesizedExpression', 'TSAsExpression', 'TSTypeAssertion', 'TSNonNullExpression', 'TSSatisfiesExpression']);
const COMPARISONS = new Set(['==', '===', '!=', '!==', '<', '>', '<=', '>=']);
const KEEPS_UNIT = new Set(['Math.round', 'Math.floor', 'Math.ceil', 'Math.trunc', 'Math.abs', 'Math.min', 'Math.max', 'Number', 'parseInt', 'parseFloat']);
const STRIPE_MINOR: Readonly<Record<string, string>> = { inr: 'paise', usd: 'cent' };

const isNode = (value: unknown): value is Node =>
  typeof value === 'object' && value !== null && typeof (value as { type?: unknown }).type === 'string';
const unwrap = (node: Any): Any => (node && WRAPPERS.has(node.type) ? unwrap(node.expression) : node);
const isMember = (node: Any): boolean => node?.type === 'MemberExpression' || node?.type === 'OptionalMemberExpression';
const isCall = (node: Any): boolean => node?.type === 'CallExpression' || node?.type === 'OptionalCallExpression';
const isFunction = (node: Any): boolean => Boolean(node) && FUNCTIONS.has(node.type);

function keyOf(property: Any): string | undefined {
  if (property.computed) return property.key.type === 'StringLiteral' ? property.key.value : undefined;
  return property.key.name ?? (property.key.value === undefined ? undefined : String(property.key.value));
}

function propertyOf(member: Any): string | undefined {
  if (member.computed) return member.property.type === 'StringLiteral' ? member.property.value : undefined;
  return member.property.name;
}

/** "razorpay.orders.create" for a plain chain of names, or undefined. */
function dotted(node: Any): string | undefined {
  if (node?.type === 'Identifier') return node.name;
  if (node?.type === 'ThisExpression') return 'this';
  if (!isMember(node)) return undefined;
  const [object, property] = [dotted(node.object), propertyOf(node)];
  return object && property ? `${object}.${property}` : undefined;
}

function isText(node: Any): boolean {
  if (node?.type === 'StringLiteral' || node?.type === 'TemplateLiteral') return true;
  return node?.type === 'BinaryExpression' && node.operator === '+' && (isText(node.left) || isText(node.right));
}

export function buildConstraints(program: Node, source: string): ConstraintModel {
  return new ConstraintBuilder(program, source).build();
}

class ConstraintBuilder {
  private readonly solver = new UnitSolver();
  private readonly sinks: Anchor[] = [];
  private readonly unsupported: ConstraintModel['unsupported'] = [];
  private readonly scopes;
  private readonly lines: string[];
  private readonly ids = new WeakMap<object, string>();
  private readonly created = new Set<string>();
  private readonly functions = new Map<Binding, Any>();
  private readonly clients = new Map<Binding, 'razorpay' | 'stripe'>();
  private readonly initial = new Map<Binding, Any>();
  private readonly writes = new Map<Binding | string, { set: number; scale: number }>();
  private products: Product[] = [];
  private calls: Call[] = [];
  private nextId = 0;

  constructor(private readonly program: Node, source: string) {
    this.scopes = resolveScopes(program);
    this.lines = source.split(/\r?\n/);
  }

  build(): ConstraintModel {
    this.each(this.program, (node) => this.recordBindings(node));
    this.visit(this.program, undefined);
    this.settle();
    return { solver: this.solver, sinks: this.sinks, unsupported: this.unsupported };
  }

  // ---- first pass: what each binding is, and how it changes ----

  private recordBindings(node: Any): void {
    if (node.type === 'FunctionDeclaration' && node.id) {
      const binding = this.scopes.bindingFor.get(node.id);
      if (binding) this.functions.set(binding, node);
    }
    if (node.type === 'VariableDeclarator' && node.id.type === 'Identifier' && node.init) {
      const binding = this.scopes.bindingFor.get(node.id);
      if (!binding) return;
      const init = unwrap(node.init);
      this.initial.set(binding, init);
      if (isFunction(init)) this.functions.set(binding, init);
      const made = init.type === 'NewExpression' ? /razorpay|stripe/i.exec(dotted(init.callee) ?? '')?.[0] : undefined;
      if (made) this.clients.set(binding, made.toLowerCase() as 'razorpay' | 'stripe');
    }
    if (node.type === 'AssignmentExpression') {
      const place = this.placeOf(unwrap(node.left));
      if (!place) return;
      const seen = this.writes.get(place) ?? { set: 0, scale: 0 };
      if (['*=', '/=', '%=', '**='].includes(node.operator)) seen.scale++;
      else if (node.operator !== '+=' && node.operator !== '-=') seen.set++;
      this.writes.set(place, seen);
    }
  }

  private placeOf(node: Any): Binding | string | undefined {
    if (node.type === 'Identifier') return this.scopes.references.get(node) ?? node.name;
    return isMember(node) ? dotted(node) : undefined;
  }

  /** True when one name holds different quantities over time, so it cannot have one unit. */
  private changesMeaning(place: Binding | string | undefined): boolean {
    if (place === undefined) return false;
    const writes = this.writes.get(place);
    if (!writes) return false;
    let first = 0;
    if (typeof place !== 'string') {
      const init = this.initial.get(place);
      first = place.parameter || (init && this.constant(init) === undefined) ? 1 : 0;
    }
    return writes.scale > 0 || writes.set + first > 1;
  }

  // ---- second pass: constraints ----

  private visit(node: Any, fn: Any): void {
    const inside = isFunction(node) ? node : fn;
    switch (node.type) {
      case 'VariableDeclarator': this.declare(node); break;
      case 'AssignmentExpression': this.assign(node); break;
      case 'ReturnStatement':
        if (node.argument && inside && this.constant(node.argument) === undefined) this.same(this.returnOf(inside), this.expr(node.argument), node);
        break;
      case 'ArrowFunctionExpression':
        if (node.body.type !== 'BlockStatement' && this.constant(node.body) === undefined) this.same(this.returnOf(node), this.expr(node.body), node.body);
        break;
      case 'ObjectExpression': this.objectNames(node); break;
      case 'BinaryExpression': case 'LogicalExpression': case 'ConditionalExpression':
      case 'CallExpression': case 'OptionalCallExpression': case 'NewExpression':
      case 'MemberExpression': case 'OptionalMemberExpression':
        this.expr(node);
        break;
      default:
    }
    this.children(node, (child) => this.visit(child, inside));
  }

  private declare({ id, init, ...rest }: Any): void {
    if (!init) return;
    const node = { id, init, ...rest };
    const value = unwrap(init);
    if (id.type === 'Identifier') {
      const binding = this.scopes.bindingFor.get(id);
      if (!binding || isFunction(value)) return;
      if (this.changesMeaning(binding) && !unitFromName(binding.name)) return;
      const symbol = this.symbol(binding);
      if (value.type === 'ObjectExpression') this.members(symbol, value);
      else if (this.constant(value) === undefined && !isText(value)) this.same(symbol, this.expr(value), node);
      return;
    }
    if (id.type === 'ObjectPattern') this.destructure(id, this.expr(value));
  }

  private destructure(pattern: Any, base: string): void {
    for (const property of pattern.properties) {
      const key = property.type === 'ObjectProperty' ? keyOf(property) : undefined;
      if (key === undefined) continue;
      const target = property.value.type === 'AssignmentPattern' ? property.value.left : property.value;
      const member = this.member(base, key, property.key);
      if (target.type === 'ObjectPattern') this.destructure(target, member);
      const binding = target.type === 'Identifier' ? this.scopes.bindingFor.get(target) : undefined;
      if (binding && !this.changesMeaning(binding)) this.solver.link(this.symbol(binding), member, ONE, this.at(property));
    }
  }

  private members(base: string, object: Any): void {
    for (const property of object.properties) {
      const key = property.type === 'ObjectProperty' ? keyOf(property) : undefined;
      if (key === undefined) continue;
      const value = unwrap(property.value);
      const member = this.member(base, key, property.key);
      if (value.type === 'ObjectExpression') this.members(member, value);
      else if (!isFunction(value) && this.constant(value) === undefined) this.same(member, this.expr(value), property);
    }
  }

  /** `{ totalPaise: priceInRupees }` contradicts itself, wherever the object goes. */
  private objectNames(object: Any): void {
    for (const property of object.properties) {
      const key = property.type === 'ObjectProperty' ? keyOf(property) : undefined;
      if (key && unitFromName(key) && this.constant(property.value) === undefined && !isFunction(unwrap(property.value))) {
        this.same(this.namedTarget(key, property.key), this.expr(property.value), property);
      }
    }
  }

  private assign(node: Any): void {
    const left = unwrap(node.left);
    if (!['=', '+=', '-=', '??=', '||='].includes(node.operator)) return;
    if (this.constant(node.right) !== undefined || isText(unwrap(node.right)) || isFunction(unwrap(node.right))) return;
    const name = left.type === 'Identifier' ? left.name : isMember(left) ? propertyOf(left) : undefined;
    if (name === undefined) return;
    const value = this.expr(node.right);
    // Each write to a named place is checked on its own, so `x = x * 100` can be caught.
    if (unitFromName(name)) this.same(this.namedTarget(name, left), value, node);
    else if (!this.changesMeaning(this.placeOf(left))) this.same(this.expr(left), value, node);
  }

  /** The solver node for an expression. Each syntax node is processed once. */
  private expr(raw: Any): string {
    const node = unwrap(raw);
    const known = this.ids.get(node);
    if (known) return known;
    if (node.type === 'AwaitExpression' || (node.type === 'UnaryExpression' && (node.operator === '-' || node.operator === '+'))) return this.remember(node, this.expr(node.argument));
    if (node.type === 'AssignmentExpression') return this.remember(node, this.expr(node.right));
    if (node.type === 'Identifier') return this.remember(node, this.identifier(node));
    if (isMember(node)) return this.remember(node, this.memberExpression(node));

    const id = this.remember(node, this.fresh());
    if (node.type === 'ConditionalExpression') this.join(id, [node.consequent, node.alternate], node);
    else if (node.type === 'LogicalExpression') this.join(id, node.operator === '&&' ? [node.right] : [node.left, node.right], node);
    else if (node.type === 'BinaryExpression') this.binary(id, node);
    else if (isCall(node)) this.call(id, node);
    else if (node.type === 'NewExpression' && dotted(node.callee) === 'Date' && node.arguments.length === 1 && !isText(node.arguments[0])) {
      this.demand(node.arguments[0], 'millisecond', 'new Date()', true);
    }
    return id;
  }

  private identifier(node: Any): string {
    const binding = this.scopes.references.get(node) ?? this.scopes.bindingFor.get(node);
    if (!binding) {
      const id = `global:${node.name}`;
      if (this.isNew(id)) this.nameFact(id, node.name, 'source', node);
      return id;
    }
    return this.changesMeaning(binding) && !unitFromName(binding.name) ? this.fresh() : this.symbol(binding);
  }

  private memberExpression(node: Any): string {
    const property = propertyOf(node);
    if (property === undefined) { this.expr(node.object); return this.fresh(); }
    if (!unitFromName(property) && this.changesMeaning(dotted(node))) return this.fresh();
    return this.member(node.object.type === 'ThisExpression' ? 'this' : this.expr(node.object), property, node);
  }

  private binary(id: string, node: Any): void {
    const { operator, left, right } = node;
    if (operator === '*' || operator === '/') return this.product(id, node);
    if ((operator !== '+' && operator !== '-' && !COMPARISONS.has(operator)) || isText(node)) return;
    if (!COMPARISONS.has(operator)) return this.join(id, [left, right], node);
    const comparable = [left, right].every((side) => this.constant(side) === undefined && !isText(unwrap(side)));
    if (comparable) this.same(this.expr(left), this.expr(right), node);
  }

  /** Every value that can flow into `id` has the same unit. Bare numbers say nothing. */
  private join(id: string, values: Any[], node: Any): void {
    for (const value of values) if (this.constant(value) === undefined && !isText(unwrap(value))) this.same(id, this.expr(value), node);
  }

  private product(id: string, node: Any): void {
    const product: Product = { id, node, over: [], under: [], times: [], dividedBy: [] };
    const flatten = (raw: Any, inverted: boolean): void => {
      const part = unwrap(raw);
      const value = this.constant(part);
      if (value) (inverted ? product.dividedBy : product.times).push(value);
      else if (part.type === 'BinaryExpression' && (part.operator === '*' || part.operator === '/')) {
        flatten(part.left, inverted);
        flatten(part.right, part.operator === '/' ? !inverted : inverted);
      } else {
        this.expr(part);
        (inverted ? product.under : product.over).push(part);
      }
    };
    flatten(node, false);
    if (product.over.length) this.products.push(product);
  }

  // ---- calls and known facts ----

  private call(id: string, node: Any): void {
    const name = dotted(node.callee) ?? '';
    const method = isMember(node.callee) ? propertyOf(node.callee) : undefined;
    const args = node.arguments.filter((argument: Any) => argument.type !== 'SpreadElement');
    this.knownSinks(node, name, args);

    if (name === 'Date.now' || method === 'getTime') {
      this.solver.anchor({ node: id, unit: units.millisecond!, role: 'source', label: this.at(node).code, location: this.at(node), quiet: false });
      return;
    }
    if (KEEPS_UNIT.has(name)) return this.join(id, name.startsWith('Math.') ? args : args.slice(0, 1), node);
    if (method === 'toFixed' || method === 'valueOf') return this.same(id, this.expr(node.callee.object), node);
    if (method === 'reduce' && isFunction(args[0])) {
      const total = this.parameter(args[0], 0);
      this.solver.link(id, this.returnOf(args[0]), ONE, this.at(node));
      if (total) this.solver.link(total, this.returnOf(args[0]), ONE, null);
      return;
    }

    const binding = node.callee.type === 'Identifier' ? this.scopes.references.get(node.callee) : undefined;
    const fn = binding && !this.writes.has(binding) ? this.functions.get(binding) : undefined;
    if (fn) { this.calls.push({ id, node, fn, linked: new Set() }); return; }
    const stated = unitFromFunctionName(method ?? name);
    if (stated) this.solver.anchor({ node: id, unit: units[stated]!, role: 'source', label: `${method ?? name}()`, location: this.at(node), quiet: false });
  }

  private knownSinks(node: Any, name: string, args: Any[]): void {
    if (/^(?:window\.|globalThis\.)?set(?:Timeout|Interval)$/.test(name) && args[1]) this.demand(args[1], 'millisecond', `The ${name} delay`);

    const options = unwrap(args[0]);
    if (options?.type !== 'ObjectExpression') return;
    if (name === 'jwt.sign') {
      for (const key of ['exp', 'iat']) {
        const value = this.property(options, key);
        if (value) this.demand(value, 'second', `The JWT ${key} claim`);
      }
    }
    const client = this.clientOf(node.callee);
    if (client === 'razorpay' && name.endsWith('.orders.create')) {
      const amount = this.property(options, 'amount');
      if (amount) this.demand(amount, 'paise', 'The Razorpay amount');
    }
    if (client === 'stripe') this.stripeAmounts(options);
  }

  private stripeAmounts(object: Any): void {
    const currency = unwrap(this.property(object, 'currency'));
    const unit = currency?.type === 'StringLiteral' ? STRIPE_MINOR[currency.value.toLowerCase()] : undefined;
    for (const property of object.properties) {
      if (property.type !== 'ObjectProperty') continue;
      const value = unwrap(property.value);
      if (['amount', 'unit_amount'].includes(keyOf(property) ?? '')) {
        if (unit) this.demand(value, unit, 'The Stripe amount');
        else if (this.constant(value) === undefined) this.unsupported.push({ label: 'The Stripe amount', location: this.at(value) });
      }
      const nested = value.type === 'ArrayExpression' ? value.elements.map(unwrap) : [value];
      for (const child of nested) if (child?.type === 'ObjectExpression') this.stripeAmounts(child);
    }
  }

  private clientOf(callee: Any): 'razorpay' | 'stripe' | undefined {
    let root = callee;
    while (isMember(root)) root = root.object;
    const binding = root?.type === 'Identifier' ? this.scopes.references.get(root) : undefined;
    const made = binding && this.clients.get(binding);
    if (made) return made;
    // The last part is the method, so only the receiver is searched for a client name.
    const receiver = dotted(callee?.object) ?? '';
    if (/razorpay|rzp/i.test(receiver)) return 'razorpay';
    return /stripe/i.test(receiver) ? 'stripe' : undefined;
  }

  private property(object: Any, name: string): Any {
    return object.properties.find((property: Any) => property.type === 'ObjectProperty' && keyOf(property) === name)?.value;
  }

  private demand(value: Any, unit: string, label: string, quiet = false): void {
    if (this.constant(value) !== undefined || isText(unwrap(value))) return;
    const sink: Anchor = { node: this.fresh(), unit: units[unit]!, role: 'sink', label, location: this.at(value), quiet };
    this.solver.anchor(sink);
    this.solver.link(sink.node, this.expr(value), ONE, null);
    this.sinks.push(sink);
  }

  // ---- constraints that need evidence before they can be stated ----

  private settle(): void {
    this.propagate(false);
    this.instantiateCalls();
    this.propagate(false);
    this.propagate(true);
    this.instantiateCalls();
    this.propagate(true);
  }

  private propagate(backwards: boolean): void {
    for (let changed = true; changed;) {
      changed = false;
      this.products = this.products.filter((product) => {
        const settled = this.settleProduct(product, backwards);
        changed ||= settled;
        return !settled;
      });
      for (const call of this.calls) changed = this.settleCall(call) || changed;
    }
  }

  private has(node: string): boolean { return this.solver.factsAbout(node).length > 0; }

  /** Returns true once nothing more can be learned from this product. */
  private settleProduct({ id, node, over, under, times, dividedBy }: Product, backwards: boolean): boolean {
    if (under.some((part) => this.has(this.expr(part)))) return true; // a rate or a ratio
    const measured = over.filter((part) => this.has(this.expr(part)));
    if (measured.length > 1) return true; // money times time has no single unit
    let main = measured[0];
    if (!main && backwards && over.length === 1 && this.has(id)) main = over[0];
    if (!main) return false;

    const dimension = (this.solver.factsAbout(this.expr(main))[0] ?? this.solver.factsAbout(id)[0])!.unit.dimension;
    const ratio = this.conversion(dimension, over.filter((part) => part !== main), times, dividedBy);
    if (ratio) this.solver.link(id, this.expr(main), ratio, this.at(node));
    return true;
  }

  /** size(result) / size(measured), or undefined when the code does not settle it. */
  private conversion(dimension: string, others: Any[], times: Rational[], dividedBy: Rational[]): Rational | undefined {
    const converts = (value: Rational): boolean => CONVERSIONS[dimension]!.some((known) => equal(known, value));
    const up = [...times];
    const down = [...dividedBy];
    const take = (list: Rational[], value: Rational): boolean => {
      const index = list.findIndex((item) => equal(item, value));
      if (index >= 0) list.splice(index, 1);
      return index >= 0;
    };
    if (dimension !== 'time') {
      if ([...up, ...down].some((value) => equal(value, HUNDREDTH))) return undefined;
      const percent = up.some((value) => !converts(value) && !equal(value, ONE)) || others.some((part) => this.isPercent(part));
      if (percent) take(down, HUNDRED);
      else if (down.some(converts) && !up.some(converts) && others.some((part) => !this.isCount(part))) return undefined;
    }
    for (const value of [...up]) if (take(down, value)) take(up, value);
    const product = (list: Rational[]): Rational => list.filter(converts).reduce(multiply, ONE);
    return divide(product(down), product(up));
  }

  private lastName(node: Any): string {
    return node.type === 'Identifier' ? node.name : isMember(node) ? propertyOf(node) ?? '' : '';
  }

  private isCount(node: Any): boolean { return looksLikeCount(this.lastName(node)); }

  private isPercent(node: Any): boolean {
    if (looksLikePercent(this.lastName(node))) return true;
    if (node.type !== 'BinaryExpression' || !['+', '-'].includes(node.operator)) return false;
    return [node.left, node.right].some((side) => {
      const value = this.constant(side);
      return value ? equal(value, HUNDRED) : this.isPercent(unwrap(side));
    });
  }

  /** A parameter or return whose unit is fixed inside the function constrains every caller. */
  private settleCall(call: Call): boolean {
    let changed = false;
    call.node.arguments.forEach((argument: Any, index: number) => {
      const parameter = this.parameter(call.fn, index);
      if (!parameter || call.linked.has(index) || !this.has(parameter) || this.constant(argument) !== undefined || argument.type === 'SpreadElement') return;
      call.linked.add(index);
      changed = this.solver.link(parameter, this.expr(argument), ONE, this.at(call.node)) || changed;
    });
    if (!call.linked.has(-1) && this.has(this.returnOf(call.fn))) {
      call.linked.add(-1);
      changed = this.solver.link(call.id, this.returnOf(call.fn), ONE, this.at(call.node)) || changed;
    }
    return changed;
  }

  /**
   * A helper such as `round(x)` works for any unit. Each call gets its own copy of the
   * relation, so using it for paise and for rupees is not a contradiction.
   */
  private instantiateCalls(): void {
    for (const call of this.calls) {
      if (call.linked.has(-1)) continue;
      call.node.arguments.forEach((argument: Any, index: number) => {
        const parameter = this.parameter(call.fn, index);
        const ratio = parameter && this.solver.ratio(this.returnOf(call.fn), parameter);
        if (!ratio || call.linked.has(index) || argument.type === 'SpreadElement' || this.constant(argument) !== undefined) return;
        call.linked.add(index);
        this.solver.link(call.id, this.expr(argument), ratio, this.at(call.node));
      });
    }
  }

  // ---- nodes ----

  private symbol(binding: Binding): string {
    const id = `symbol:${binding.id}`;
    if (this.isNew(id) && !this.functions.has(binding)) this.nameFact(id, binding.name, 'target', binding.declaration);
    return id;
  }

  private member(base: string, property: string, node: Any): string {
    const id = `${base}.${property}`;
    if (this.isNew(id)) this.nameFact(id, property, 'source', node);
    return id;
  }

  private returnOf(fn: Any): string {
    const id = `return:${fn.start}`;
    if (this.isNew(id)) {
      const name = fn.id?.name ?? [...this.functions].find(([, node]) => node === fn)?.[0].name;
      const unit = name && unitFromFunctionName(name);
      if (unit) this.solver.anchor({ node: id, unit: units[unit]!, role: 'target', label: `${name}()`, location: this.at(fn.id ?? fn), quiet: false });
    }
    return id;
  }

  private parameter(fn: Any, index: number): string | undefined {
    const raw = fn.params[index];
    const parameter = raw?.type === 'AssignmentPattern' ? raw.left : raw;
    const binding = parameter?.type === 'Identifier' ? this.scopes.bindingFor.get(parameter) : undefined;
    return binding && !this.changesMeaning(binding) ? this.symbol(binding) : undefined;
  }

  private namedTarget(name: string, node: Any): string {
    const id = this.fresh();
    this.nameFact(id, name, 'target', node);
    return id;
  }

  private nameFact(id: string, name: string, role: 'source' | 'target', node: Any): void {
    const unit = unitFromName(name);
    if (unit) this.solver.anchor({ node: id, unit: units[unit]!, role, label: name, location: this.at(node), quiet: false });
  }

  private same(left: string, right: string, node: Any): void { this.solver.link(left, right, ONE, this.at(node)); }
  private fresh(): string { return `node:${this.nextId++}`; }
  private remember(node: object, id: string): string { this.ids.set(node, id); return id; }
  private isNew(id: string): boolean { return !this.created.has(id) && Boolean(this.created.add(id)); }

  // ---- helpers ----

  /** The exact value of a number, constant arithmetic, or a constant without a unit. */
  private constant(raw: Any): Rational | undefined {
    const node = unwrap(raw);
    if (node?.type === 'NumericLiteral') return parseDecimal(node.extra?.raw ?? String(node.value)) ?? parseDecimal(String(node.value));
    if (node?.type === 'UnaryExpression' && node.operator === '-') {
      const value = this.constant(node.argument);
      return value && rational(-value.numerator, value.denominator);
    }
    if (node?.type === 'Identifier') {
      const binding = this.scopes.references.get(node);
      const init = binding && !this.writes.has(binding) && !unitFromName(binding.name) ? this.initial.get(binding) : undefined;
      return init && init.start < node.start ? this.constant(init) : undefined;
    }
    if (node?.type !== 'BinaryExpression' || !['+', '-', '*', '/'].includes(node.operator)) return undefined;
    const left = this.constant(node.left);
    const right = left && this.constant(node.right);
    if (!left || !right) return undefined;
    if (node.operator === '*') return multiply(left, right);
    if (node.operator === '/') return right.numerator === 0n ? undefined : divide(left, right);
    const sign = node.operator === '-' ? -1n : 1n;
    return rational(left.numerator * right.denominator + sign * right.numerator * left.denominator, left.denominator * right.denominator);
  }

  private at(node: Any): SourceLocation {
    const { start, end } = node.loc;
    const text = this.lines.slice(start.line - 1, end.line);
    text[text.length - 1] = text.at(-1)!.slice(0, end.column);
    text[0] = text[0]!.slice(start.column);
    const code = text.join(' ').replace(/\s+/g, ' ').trim();
    return { line: start.line, column: start.column, code: code.length > 160 ? `${code.slice(0, 159)}…` : code };
  }

  private children(node: Any, visit: (child: Any) => void): void {
    for (const [key, value] of Object.entries(node)) {
      if (key === 'loc' || key.endsWith('Comments')) continue;
      if (Array.isArray(value)) value.forEach((item) => { if (isNode(item)) visit(item); });
      else if (isNode(value)) visit(value);
    }
  }

  private each(node: Any, visit: (node: Any) => void): void {
    visit(node);
    this.children(node, (child) => this.each(child, visit));
  }
}
