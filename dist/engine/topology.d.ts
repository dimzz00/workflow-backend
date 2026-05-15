import { DagNode, ExecutionLevel, TopologicalSortResult } from './types';
export declare function computeLevels(nodes: DagNode[]): TopologicalSortResult;
export declare function getLevelForNode(nodeId: string, levels: ExecutionLevel[]): number;
export declare function getNodesByLevel(levels: ExecutionLevel[], level: number): string[];
export declare function getMaxLevel(levels: ExecutionLevel[]): number;
export declare function getDependents(nodeId: string, nodes: DagNode[]): string[];
export declare function areDependenciesMet(nodeId: string, nodes: DagNode[], completedStepIds: Set<string>): boolean;
export declare function getReadyNodes(nodes: DagNode[], completedStepIds: Set<string>): string[];
//# sourceMappingURL=topology.d.ts.map