import type { Node } from '@babel/types';

export interface Binding {
  id: string;
  name: string;
  declaration: Node;
  scope: Scope;
  reassigned: boolean;
  parameter: boolean;
}

export interface Scope {
  id: string;
  parent?: Scope;
  bindings: Map<string, Binding>;
  children: Scope[];
  node: Node;
}

export interface ScopeIndex {
  root: Scope;
  byNode: WeakMap<object, Scope>;
  bindingFor: WeakMap<object, Binding>;
  references: WeakMap<object, Binding>;
  bindings: Binding[];
}

type AnyNode = Node & Record<string, any>;

const VALUE_WRAPPERS = new Set(['TSAsExpression', 'TSNonNullExpression', 'TSTypeAssertion', 'TSSatisfiesExpression']);

function isNode(value: unknown): value is Node {
  return typeof value === 'object' && value !== null && typeof (value as { type?: unknown }).type === 'string';
}

function childNodes(node: Node): Node[] {
  const children: Node[] = [];
  for (const [key, value] of Object.entries(node)) {
    if (['loc', 'start', 'end', 'comments', 'tokens'].includes(key)) continue;
    if (Array.isArray(value)) {
      for (const item of value) if (isNode(item)) children.push(item);
    } else if (isNode(value)) children.push(value);
  }
  return children;
}

function isFunction(node: Node): boolean {
  return ['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression', 'ObjectMethod', 'ClassMethod', 'ClassPrivateMethod'].includes(node.type);
}

function isBlockScope(node: Node): boolean {
  return ['BlockStatement', 'CatchClause', 'ForStatement', 'ForInStatement', 'ForOfStatement', 'SwitchStatement'].includes(node.type);
}

function declarePattern(pattern: Node, scope: Scope, bindingFor: WeakMap<object, Binding>, bindings: Binding[], nextBinding: () => number, parameter: boolean): void {
  const node = pattern as AnyNode;
  if (node.type === 'Identifier') {
    const existing = scope.bindings.get(node.name);
    if (existing) {
      bindingFor.set(pattern, existing);
      return;
    }
    const binding: Binding = { id: `symbol:${nextBinding()}`, name: node.name, declaration: pattern, scope, reassigned: false, parameter };
    scope.bindings.set(node.name, binding);
    bindingFor.set(pattern, binding);
    bindings.push(binding);
    return;
  }
  if (node.type === 'RestElement') { declarePattern(node.argument, scope, bindingFor, bindings, nextBinding, parameter); return; }
  if (node.type === 'AssignmentPattern') { declarePattern(node.left, scope, bindingFor, bindings, nextBinding, parameter); return; }
  if (node.type === 'ArrayPattern') {
    for (const item of node.elements) if (item && isNode(item)) declarePattern(item, scope, bindingFor, bindings, nextBinding, parameter);
    return;
  }
  if (node.type === 'ObjectPattern') {
    for (const property of node.properties) {
      if (property.type === 'RestElement') declarePattern(property.argument, scope, bindingFor, bindings, nextBinding, parameter);
      else declarePattern(property.value, scope, bindingFor, bindings, nextBinding, parameter);
    }
  }
}

function patternIdentifiers(pattern: Node): Node[] {
  const node = pattern as AnyNode;
  if (node.type === 'Identifier') return [pattern];
  if (node.type === 'RestElement') return patternIdentifiers(node.argument);
  if (node.type === 'AssignmentPattern') return patternIdentifiers(node.left);
  return childNodes(pattern).flatMap(patternIdentifiers);
}

function isReferenceIdentifier(node: Node, parent: Node | undefined, key: string | undefined): boolean {
  if (node.type !== 'Identifier' || !parent) return false;
  const p = parent as AnyNode;
  if ((p.type === 'VariableDeclarator' && key === 'id') || (isFunction(parent) && key === 'id') ||
      ((p.type === 'FunctionDeclaration' || p.type === 'FunctionExpression' || p.type === 'ArrowFunctionExpression') && key === 'params') ||
      (p.type === 'ClassDeclaration' && key === 'id') || (p.type === 'CatchClause' && key === 'param')) return false;
  if ((p.type === 'MemberExpression' || p.type === 'OptionalMemberExpression') && key === 'property' && !p.computed) return false;
  if (p.type === 'ObjectProperty' && key === 'key' && !p.computed && !p.shorthand) return false;
  if (p.type === 'ObjectMethod' && key === 'key' && !p.computed) return false;
  if (['LabeledStatement', 'BreakStatement', 'ContinueStatement'].includes(p.type)) return false;
  if (p.type.startsWith('TS') && !VALUE_WRAPPERS.has(p.type)) return false;
  return true;
}

export function resolveScopes(program: Node): ScopeIndex {
  let nextScopeId = 0;
  let nextBindingId = 0;
  const nextBinding = (): number => nextBindingId++;
  const root: Scope = { id: `scope:${nextScopeId++}`, bindings: new Map(), children: [], node: program };
  const byNode = new WeakMap<object, Scope>();
  const bindingFor = new WeakMap<object, Binding>();
  const references = new WeakMap<object, Binding>();
  const bindings: Binding[] = [];

  const makeScope = (parent: Scope, node: Node): Scope => {
    const scope: Scope = { id: `scope:${nextScopeId++}`, parent, bindings: new Map(), children: [], node };
    parent.children.push(scope);
    return scope;
  };

  const walk = (node: Node, current: Scope, parent?: Node): void => {
    const raw = node as AnyNode;
    let scope = current;
    if (isFunction(node)) scope = makeScope(current, node);
    else if (node !== program && isBlockScope(node)) scope = makeScope(current, node);
    byNode.set(node, scope);

    if ((raw.type === 'FunctionDeclaration' || raw.type === 'ClassDeclaration') && raw.id?.type === 'Identifier') {
      declarePattern(raw.id, current, bindingFor, bindings, nextBinding, false);
    }
    if (raw.type === 'FunctionExpression' && raw.id?.type === 'Identifier') declarePattern(raw.id, scope, bindingFor, bindings, nextBinding, false);
    if (isFunction(node)) for (const parameter of raw.params as Node[]) declarePattern(parameter, scope, bindingFor, bindings, nextBinding, true);
    if (raw.type === 'VariableDeclarator') {
      let target = scope;
      if ((parent as AnyNode | undefined)?.kind === 'var') {
        while (target.parent && target.node.type !== 'Program' && !isFunction(target.node)) target = target.parent;
      }
      if (raw.id) {
        declarePattern(raw.id, target, bindingFor, bindings, nextBinding, false);
        for (const identifier of patternIdentifiers(raw.id)) byNode.set(identifier, target);
      }
    }
    if (raw.type === 'CatchClause' && raw.param) declarePattern(raw.param, scope, bindingFor, bindings, nextBinding, true);

    for (const [key, value] of Object.entries(raw)) {
      if (['loc', 'start', 'end', 'comments', 'tokens'].includes(key)) continue;
      if (Array.isArray(value)) {
        for (const item of value) if (isNode(item)) walk(item, scope, node);
      } else if (isNode(value)) walk(value, scope, node);
    }
  };
  walk(program, root);

  const resolve = (scope: Scope, name: string): Binding | undefined => {
    for (let cursor: Scope | undefined = scope; cursor; cursor = cursor.parent) {
      const found = cursor.bindings.get(name);
      if (found) return found;
    }
    return undefined;
  };
  const markPatternWrites = (pattern: Node): void => {
    for (const identifier of patternIdentifiers(pattern)) {
      const binding = bindingFor.get(identifier);
      if (binding) binding.reassigned = true;
    }
  };
  const referenceWalk = (node: Node, parent?: Node, key?: string): void => {
    const raw = node as AnyNode;
    const scope = byNode.get(node) ?? root;
    if (isReferenceIdentifier(node, parent, key)) {
      const binding = resolve(scope, raw.name);
      if (binding) references.set(node, binding);
    }
    if (raw.type === 'AssignmentExpression' || raw.type === 'UpdateExpression') {
      const target = raw.type === 'AssignmentExpression' ? raw.left as Node : raw.argument as Node;
      if ((target as AnyNode).type === 'Identifier') {
        const identifier = target as AnyNode;
        const binding = references.get(target) ?? resolve(scope, identifier.name);
        if (binding) binding.reassigned = true;
      } else if (['ObjectPattern', 'ArrayPattern'].includes((target as AnyNode).type)) markPatternWrites(target);
    }
    for (const [childKey, value] of Object.entries(raw)) {
      if (['loc', 'start', 'end', 'comments', 'tokens'].includes(childKey)) continue;
      if (Array.isArray(value)) {
        for (const item of value) if (isNode(item)) referenceWalk(item, node, childKey);
      } else if (isNode(value)) referenceWalk(value, node, childKey);
    }
  };
  referenceWalk(program);
  return { root, byNode, bindingFor, references, bindings };
}
