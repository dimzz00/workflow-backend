import { DagNode, ExecutionLevel, TopologicalSortResult } from './types';

export function computeLevels(nodes: DagNode[]): TopologicalSortResult {
  const inDegree = new Map<string, number>();
  const nodeMap = new Map<string, DagNode>();
  const adjacency = new Map<string, string[]>();

  for (const node of nodes) {
    nodeMap.set(node.id, node);
    inDegree.set(node.id, node.dependencies.length);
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

  const levels: ExecutionLevel[] = [];
  const sorted: string[] = [];
  let currentLevel = 0;
  let queue = nodes
    .filter((n) => inDegree.get(n.id) === 0)
    .map((n) => n.id);

  while (queue.length > 0) {
    levels.push({ level: currentLevel, nodeIds: [...queue] });
    sorted.push(...queue);

    const nextQueue: string[] = [];
    for (const nodeId of queue) {
      const neighbors = adjacency.get(nodeId) ?? [];
      for (const neighbor of neighbors) {
        const newInDegree = (inDegree.get(neighbor) ?? 1) - 1;
        inDegree.set(neighbor, newInDegree);
        if (newInDegree === 0) {
          nextQueue.push(neighbor);
        }
      }
    }

    queue = nextQueue;
    currentLevel++;
  }

  return { sorted, levels };
}

export function getLevelForNode(
  nodeId: string,
  levels: ExecutionLevel[],
): number {
  for (const level of levels) {
    if (level.nodeIds.includes(nodeId)) {
      return level.level;
    }
  }
  return -1;
}

export function getNodesByLevel(
  levels: ExecutionLevel[],
  level: number,
): string[] {
  const l = levels.find((l) => l.level === level);
  return l?.nodeIds ?? [];
}

export function getMaxLevel(levels: ExecutionLevel[]): number {
  if (levels.length === 0) return -1;
  return levels[levels.length - 1].level;
}

export function getDependents(
  nodeId: string,
  nodes: DagNode[],
): string[] {
  return nodes
    .filter((n) => n.dependencies.includes(nodeId))
    .map((n) => n.id);
}

export function areDependenciesMet(
  nodeId: string,
  nodes: DagNode[],
  completedStepIds: Set<string>,
): boolean {
  const node = nodes.find((n) => n.id === nodeId);
  if (!node) return false;
  if (node.dependencies.length === 0) return true;
  return node.dependencies.every((depId) => completedStepIds.has(depId));
}

export function getReadyNodes(
  nodes: DagNode[],
  completedStepIds: Set<string>,
): string[] {
  return nodes
    .filter((n) => !completedStepIds.has(n.id))
    .filter((n) => areDependenciesMet(n.id, nodes, completedStepIds))
    .map((n) => n.id);
}
