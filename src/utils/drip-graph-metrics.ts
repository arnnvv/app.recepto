/**
 * Minimal drip graph shape for computing depth/breadth without depending on API types.
 */
export interface DripGraphInput {
  nodes: { id: string; node_type: string }[];
  edges: { source: string; target: string }[];
  entry_node_id: string;
}

/**
 * Max depth: longest path from entry counting only ACTION nodes (no parallel branches).
 * Uses DFS; cycles are skipped so the result is finite.
 */
export function getDripMaxDepth(drip: DripGraphInput): number {
  const nodes = drip.nodes ?? [];
  const edges = drip.edges ?? [];
  const entryId = drip.entry_node_id;
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const outgoing = new Map<string, string[]>();
  for (const e of edges) {
    const list = outgoing.get(e.source) ?? [];
    list.push(e.target);
    outgoing.set(e.source, list);
  }
  if (!entryId || !nodeMap.has(entryId)) return 0;

  let maxDepth = 0;

  function dfs(nodeId: string, pathVisited: Set<string>, actionCount: number): void {
    const node = nodeMap.get(nodeId);
    if (!node) return;
    const nextCount = actionCount + (node.node_type === "ACTION" ? 1 : 0);
    maxDepth = Math.max(maxDepth, nextCount);

    const targets = outgoing.get(nodeId) ?? [];
    for (const targetId of targets) {
      if (pathVisited.has(targetId)) continue;
      pathVisited.add(targetId);
      dfs(targetId, pathVisited, nextCount);
      pathVisited.delete(targetId);
    }
  }

  const pathVisited = new Set<string>([entryId]);
  dfs(entryId, pathVisited, 0);
  return maxDepth;
}

/**
 * Max breadth: maximum number of nodes at any single level (BFS level width).
 */
export function getDripMaxBreadth(drip: DripGraphInput): number {
  const edges = drip.edges ?? [];
  const entryId = drip.entry_node_id;
  const outgoing = new Map<string, string[]>();
  for (const e of edges) {
    const list = outgoing.get(e.source) ?? [];
    list.push(e.target);
    outgoing.set(e.source, list);
  }
  if (!entryId) return 0;

  let maxBreadth = 0;
  let level = new Set<string>([entryId]);
  const seen = new Set<string>(level);

  while (level.size > 0) {
    maxBreadth = Math.max(maxBreadth, level.size);
    const nextLevel = new Set<string>();
    for (const nodeId of level) {
      for (const targetId of outgoing.get(nodeId) ?? []) {
        if (!seen.has(targetId)) {
          seen.add(targetId);
          nextLevel.add(targetId);
        }
      }
    }
    level = nextLevel;
  }
  return maxBreadth;
}
