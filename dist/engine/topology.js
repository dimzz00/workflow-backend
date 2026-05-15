"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.computeLevels = computeLevels;
exports.getLevelForNode = getLevelForNode;
exports.getNodesByLevel = getNodesByLevel;
exports.getMaxLevel = getMaxLevel;
exports.getDependents = getDependents;
exports.areDependenciesMet = areDependenciesMet;
exports.getReadyNodes = getReadyNodes;
function computeLevels(nodes) {
    const inDegree = new Map();
    const nodeMap = new Map();
    const adjacency = new Map();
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
    const levels = [];
    const sorted = [];
    let currentLevel = 0;
    let queue = nodes
        .filter((n) => inDegree.get(n.id) === 0)
        .map((n) => n.id);
    while (queue.length > 0) {
        levels.push({ level: currentLevel, nodeIds: [...queue] });
        sorted.push(...queue);
        const nextQueue = [];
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
function getLevelForNode(nodeId, levels) {
    for (const level of levels) {
        if (level.nodeIds.includes(nodeId)) {
            return level.level;
        }
    }
    return -1;
}
function getNodesByLevel(levels, level) {
    const l = levels.find((l) => l.level === level);
    return l?.nodeIds ?? [];
}
function getMaxLevel(levels) {
    if (levels.length === 0)
        return -1;
    return levels[levels.length - 1].level;
}
function getDependents(nodeId, nodes) {
    return nodes
        .filter((n) => n.dependencies.includes(nodeId))
        .map((n) => n.id);
}
function areDependenciesMet(nodeId, nodes, completedStepIds) {
    const node = nodes.find((n) => n.id === nodeId);
    if (!node)
        return false;
    if (node.dependencies.length === 0)
        return true;
    return node.dependencies.every((depId) => completedStepIds.has(depId));
}
function getReadyNodes(nodes, completedStepIds) {
    return nodes
        .filter((n) => !completedStepIds.has(n.id))
        .filter((n) => areDependenciesMet(n.id, nodes, completedStepIds))
        .map((n) => n.id);
}
//# sourceMappingURL=topology.js.map