import { describe, it, expect } from 'vitest';
import { validateDag } from '../../engine/validation';

function makeNode(id: string, deps: string[] = []) {
  return { id, type: 'action', label: `Step ${id}`, config: {}, dependencies: deps };
}

describe('validateDag', () => {
  it('validates a valid DAG with no cycles', () => {
    const nodes = [
      makeNode('a'),
      makeNode('b', ['a']),
      makeNode('c', ['b']),
    ];
    const result = validateDag(nodes);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('validates an empty DAG as invalid', () => {
    const result = validateDag([]);
    expect(result.valid).toBe(false);
    expect(result.errors[0].type).toBe('no_entry_point');
  });

  it('detects cycles', () => {
    const nodes = [
      makeNode('a', ['c']),
      makeNode('b', ['a']),
      makeNode('c', ['b']),
    ];
    const result = validateDag(nodes);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.type === 'cycle')).toBe(true);
  });

  it('detects missing dependencies', () => {
    const nodes = [
      makeNode('a', ['nonexistent']),
    ];
    const result = validateDag(nodes);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.type === 'missing_dependency')).toBe(true);
  });

  it('detects unreachable nodes', () => {
    const nodes = [
      makeNode('a'),
      makeNode('b', ['a']),
      makeNode('c', ['d']),
    ];
    const result = validateDag(nodes);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.type === 'unreachable_node')).toBe(true);
  });

  it('detects no entry point', () => {
    const nodes = [
      makeNode('a', ['b']),
      makeNode('b', ['a']),
    ];
    const result = validateDag(nodes);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.type === 'no_entry_point')).toBe(true);
  });

  it('validates a single node with no deps', () => {
    const nodes = [makeNode('a')];
    const result = validateDag(nodes);
    expect(result.valid).toBe(true);
  });

  it('validates multiple root nodes', () => {
    const nodes = [
      makeNode('a'),
      makeNode('b'),
      makeNode('c', ['a', 'b']),
    ];
    const result = validateDag(nodes);
    expect(result.valid).toBe(true);
  });
});
