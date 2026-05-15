import { describe, it, expect } from 'vitest';
import {
  computeLevels,
  getLevelForNode,
  getNodesByLevel,
  getMaxLevel,
  getDependents,
  areDependenciesMet,
  getReadyNodes,
} from '../../engine/topology';

function makeNode(id: string, deps: string[] = []) {
  return { id, type: 'action', label: `Step ${id}`, config: {}, dependencies: deps };
}

describe('computeLevels', () => {
  it('computes levels for linear DAG', () => {
    const nodes = [makeNode('a'), makeNode('b', ['a']), makeNode('c', ['b'])];
    const { levels, sorted } = computeLevels(nodes);
    expect(levels).toHaveLength(3);
    expect(levels[0].level).toBe(0);
    expect(levels[0].nodeIds).toContain('a');
    expect(levels[1].level).toBe(1);
    expect(levels[1].nodeIds).toContain('b');
    expect(levels[2].level).toBe(2);
    expect(levels[2].nodeIds).toContain('c');
    expect(sorted).toEqual(['a', 'b', 'c']);
  });

  it('computes levels for parallel DAG', () => {
    const nodes = [
      makeNode('a'),
      makeNode('b'),
      makeNode('c', ['a', 'b']),
    ];
    const { levels } = computeLevels(nodes);
    expect(levels[0].nodeIds).toContain('a');
    expect(levels[0].nodeIds).toContain('b');
    expect(levels[1].nodeIds).toContain('c');
  });

  it('handles single node', () => {
    const nodes = [makeNode('a')];
    const { levels, sorted } = computeLevels(nodes);
    expect(levels).toHaveLength(1);
    expect(sorted).toEqual(['a']);
  });

  it('handles empty nodes', () => {
    const { levels, sorted } = computeLevels([]);
    expect(levels).toHaveLength(0);
    expect(sorted).toHaveLength(0);
  });
});

describe('getLevelForNode', () => {
  it('returns correct level number', () => {
    const nodes = [makeNode('a'), makeNode('b', ['a'])];
    const { levels } = computeLevels(nodes);
    expect(getLevelForNode('a', levels)).toBe(0);
    expect(getLevelForNode('b', levels)).toBe(1);
  });

  it('returns -1 for unknown node', () => {
    const nodes = [makeNode('a')];
    const { levels } = computeLevels(nodes);
    expect(getLevelForNode('unknown', levels)).toBe(-1);
  });
});

describe('getNodesByLevel', () => {
  it('returns nodes at a level', () => {
    const nodes = [makeNode('a')];
    const { levels } = computeLevels(nodes);
    expect(getNodesByLevel(levels, 0)).toContain('a');
    expect(getNodesByLevel(levels, 99)).toEqual([]);
  });
});

describe('getMaxLevel', () => {
  it('returns highest level', () => {
    const nodes = [makeNode('a'), makeNode('b', ['a'])];
    const { levels } = computeLevels(nodes);
    expect(getMaxLevel(levels)).toBe(1);
  });

  it('returns -1 for empty levels', () => {
    expect(getMaxLevel([])).toBe(-1);
  });
});

describe('getDependents', () => {
  it('returns downstream nodes', () => {
    const nodes = [makeNode('a'), makeNode('b', ['a']), makeNode('c', ['a'])];
    const dependents = getDependents('a', nodes);
    expect(dependents).toContain('b');
    expect(dependents).toContain('c');
    expect(dependents).toHaveLength(2);
  });

  it('returns empty array for no dependents', () => {
    const nodes = [makeNode('a')];
    expect(getDependents('a', nodes)).toEqual([]);
  });
});

describe('areDependenciesMet', () => {
  it('returns true for node with no deps', () => {
    const nodes = [makeNode('a')];
    expect(areDependenciesMet('a', nodes, new Set())).toBe(true);
  });

  it('returns true when all deps completed', () => {
    const nodes = [makeNode('a'), makeNode('b', ['a'])];
    expect(areDependenciesMet('b', nodes, new Set(['a']))).toBe(true);
  });

  it('returns false when not all deps completed', () => {
    const nodes = [makeNode('a'), makeNode('b', ['a'])];
    expect(areDependenciesMet('b', nodes, new Set())).toBe(false);
  });

  it('returns false for unknown node', () => {
    expect(areDependenciesMet('unknown', [], new Set())).toBe(false);
  });
});

describe('getReadyNodes', () => {
  it('returns nodes with all deps met', () => {
    const nodes = [makeNode('a'), makeNode('b', ['a']), makeNode('c', ['a'])];
    const ready = getReadyNodes(nodes, new Set(['a']));
    expect(ready).toContain('b');
    expect(ready).toContain('c');
    expect(ready).not.toContain('a');
  });

  it('excludes already completed nodes', () => {
    const nodes = [makeNode('a'), makeNode('b')];
    const ready = getReadyNodes(nodes, new Set(['a']));
    expect(ready).not.toContain('a');
    expect(ready).toContain('b');
  });
});
