import { DagNode, ValidationResult, ValidationError } from './types';

const VISITING = 1;
const VISITED = 2;

export function validateDag(nodes: DagNode[]): ValidationResult {
  const errors: ValidationError[] = [];

  const nodeMap = new Map<string, DagNode>();
  for (const node of nodes) {
    nodeMap.set(node.id, node);
  }

  if (nodes.length === 0) {
    errors.push({
      type: 'no_entry_point',
      message: 'DAG has no nodes',
    });
    return { valid: false, errors };
  }

  const missingDeps = findMissingDependencies(nodes, nodeMap);
  errors.push(...missingDeps);

  const cycles = findCycles(nodes, nodeMap);
  errors.push(...cycles);

  const unreachable = findUnreachableNodes(nodes, nodeMap);
  errors.push(...unreachable);

  const noEntry = findNoEntryPoint(nodes);
  errors.push(...noEntry);

  return { valid: errors.length === 0, errors };
}

function findMissingDependencies(
  nodes: DagNode[],
  nodeMap: Map<string, DagNode>,
): ValidationError[] {
  const errors: ValidationError[] = [];
  for (const node of nodes) {
    for (const depId of node.dependencies) {
      if (!nodeMap.has(depId)) {
        errors.push({
          type: 'missing_dependency',
          message: `Step "${node.label}" (${node.id}) depends on non-existent step "${depId}"`,
          nodeIds: [node.id],
        });
      }
    }
  }
  return errors;
}

function findCycles(
  nodes: DagNode[],
  nodeMap: Map<string, DagNode>,
): ValidationError[] {
  const adjacency = buildAdjacencyList(nodes);
  const state = new Map<string, number>();
  const parent = new Map<string, string | null>();

  for (const node of nodes) {
    state.set(node.id, 0);
    parent.set(node.id, null);
  }

  const cycles: string[][] = [];

  function dfs(nodeId: string): boolean {
    state.set(nodeId, VISITING);
    const neighbors = adjacency.get(nodeId) ?? [];

    for (const neighbor of neighbors) {
      if (!nodeMap.has(neighbor)) continue;

      if (state.get(neighbor) === VISITING) {
        const cycle = reconstructCycle(nodeId, neighbor, parent);
        cycles.push(cycle);
        return true;
      }

      if (state.get(neighbor) === 0) {
        parent.set(neighbor, nodeId);
        if (dfs(neighbor)) return true;
      }
    }

    state.set(nodeId, VISITED);
    return false;
  }

  for (const node of nodes) {
    if (state.get(node.id) === 0) {
      dfs(node.id);
    }
  }

  return cycles.map((cycle) => ({
    type: 'cycle' as const,
    message: `DAG contains a cycle involving ${cycle.length} steps: ${cycle.join(' -> ')}`,
    nodeIds: cycle,
  }));
}

function reconstructCycle(
  start: string,
  end: string,
  parent: Map<string, string | null>,
): string[] {
  const cycle: string[] = [end, start];
  let current = start;

  while (current !== end) {
    const p = parent.get(current);
    if (!p) break;
    current = p;
    if (current !== end) {
      cycle.push(current);
    }
  }

  return cycle.reverse();
}

function findUnreachableNodes(
  nodes: DagNode[],
  nodeMap: Map<string, DagNode>,
): ValidationError[] {
  const adjacency = buildAdjacencyList(nodes);
  const reachable = new Set<string>();
  const roots = nodes.filter((n) => n.dependencies.length === 0);

  function traverse(nodeId: string) {
    if (reachable.has(nodeId)) return;
    reachable.add(nodeId);
    const neighbors = adjacency.get(nodeId) ?? [];
    for (const neighbor of neighbors) {
      if (nodeMap.has(neighbor)) {
        traverse(neighbor);
      }
    }
  }

  for (const root of roots) {
    traverse(root.id);
  }

  const errors: ValidationError[] = [];
  for (const node of nodes) {
    if (!reachable.has(node.id) && nodes.length > 1) {
      errors.push({
        type: 'unreachable_node',
        message: `Step "${node.label}" (${node.id}) is unreachable from any entry point`,
        nodeIds: [node.id],
      });
    }
  }

  return errors;
}

function findNoEntryPoint(nodes: DagNode[]): ValidationError[] {
  const hasEntryPoint = nodes.some((n) => n.dependencies.length === 0);
  if (!hasEntryPoint && nodes.length > 0) {
    return [
      {
        type: 'no_entry_point',
        message: 'DAG has no entry point (no step with zero dependencies)',
        nodeIds: nodes.map((n) => n.id),
      },
    ];
  }
  return [];
}

function buildAdjacencyList(nodes: DagNode[]): Map<string, string[]> {
  const adjacency = new Map<string, string[]>();
  for (const node of nodes) {
    adjacency.set(node.id, []);
  }
  for (const node of nodes) {
    for (const depId of node.dependencies) {
      const neighbors = adjacency.get(depId);
      if (neighbors) {
        neighbors.push(node.id);
      }
    }
  }
  return adjacency;
}

export function buildReverseAdjacency(nodes: DagNode[]): Map<string, string[]> {
  const reverseAdj = new Map<string, string[]>();
  for (const node of nodes) {
    if (!reverseAdj.has(node.id)) {
      reverseAdj.set(node.id, []);
    }
    for (const depId of node.dependencies) {
      if (!reverseAdj.has(depId)) {
        reverseAdj.set(depId, []);
      }
      reverseAdj.get(depId)!.push(node.id);
    }
  }
  return reverseAdj;
}
