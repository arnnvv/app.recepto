/**
 * Step-based row index for layout: action nodes on step rows, condition/wait nodes
 * on dedicated in-between rows so they have space and don't overlap actions.
 * Consecutive condition nodes get separate rows (condition-after-condition) so
 * curved edges don't get squeezed. Row types are returned so layout can use
 * variable spacing (smaller gap when no condition row between steps).
 * Nodes are generic: { id, type?, node_type? }; edges: { source, target }.
 */

export interface StepRowNode {
  id: string;
  type?: string;
  node_type?: string;
}

export interface StepRowEdge {
  source: string;
  target: string;
}

function isActionOrEnd(n: StepRowNode): boolean {
  return n.type === "action" || n.type === "end" || n.node_type === "ACTION" || n.node_type === "END";
}

export interface StepRowsResult {
  /** nodeId -> 0-indexed row */
  stepRowMap: Map<string, number>;
  /** rowTypes[r] === true means row r is an action row (use larger spacing) */
  rowTypes: boolean[];
}

/**
 * Returns step row index per node and row types for variable vertical spacing.
 * - Action/end nodes: step rows (0, then after each "gap" of condition rows).
 * - Condition/wait nodes: each gets its own row; consecutive conditions get
 *   consecutive rows so curved edges aren't squeezed.
 * - rowTypes[r]: true = action row (use ACTION_ROW_HEIGHT), false = condition row
 *   (use CONDITION_ROW_HEIGHT). Layout can then use a small gap only when there
 *   are no condition rows between two step rows.
 */
export function getStepRows(nodes: StepRowNode[], edges: StepRowEdge[]): StepRowsResult {
  const stepRowMap = new Map<string, number>();
  const rowTypes: boolean[] = [];

  if (nodes.length === 0) return { stepRowMap, rowTypes };

  const byTarget = new Map<string, StepRowEdge[]>();
  for (const e of edges) {
    if (!byTarget.has(e.target)) byTarget.set(e.target, []);
    byTarget.get(e.target)!.push(e);
  }
  const nodeById = new Map(nodes.map((n) => [n.id, n]));

  const roots = nodes.filter((n) => {
    const incoming = byTarget.get(n.id);
    return !incoming || incoming.length === 0;
  });
  if (roots.length === 0) return { stepRowMap, rowTypes };

  const bySource = new Map<string, StepRowEdge[]>();
  for (const e of edges) {
    if (!bySource.has(e.source)) bySource.set(e.source, []);
    bySource.get(e.source)!.push(e);
  }

  // --- First pass: max condition chain length per gap (between step K and step K+1)
  const maxConditionDepth = new Map<number, number>();
  type State = { id: string; actionCount: number; conditionDepth: number };
  const queue1: State[] = roots.map((r) => ({ id: r.id, actionCount: 0, conditionDepth: 0 }));
  const seen1 = new Set<string>();
  const key1 = (id: string, ac: number, cd: number) => `${id}:${ac}:${cd}`;

  while (queue1.length > 0) {
    const { id: nodeId, actionCount, conditionDepth } = queue1.shift()!;
    const sk = key1(nodeId, actionCount, conditionDepth);
    if (seen1.has(sk)) continue;
    seen1.add(sk);
    const node = nodeById.get(nodeId);
    if (!node) continue;

    for (const e of bySource.get(nodeId) ?? []) {
      const child = nodeById.get(e.target);
      if (!child) continue;
      const nextActionCount = isActionOrEnd(node) ? actionCount + 1 : actionCount;
      const nextConditionDepth = isActionOrEnd(node) ? 0 : conditionDepth + 1;

      // Condition -> Action: we're in gap (actionCount - 1), chain length = conditionDepth + 1
      if (!isActionOrEnd(node) && isActionOrEnd(child)) {
        const gap = actionCount - 1; // gap 0 = between step 0 and step 1
        const chainLen = conditionDepth + 1;
        const prev = maxConditionDepth.get(gap) ?? 0;
        maxConditionDepth.set(gap, Math.max(prev, chainLen));
      }

      queue1.push({ id: e.target, actionCount: nextActionCount, conditionDepth: nextConditionDepth });
    }
  }

  // baseRow[K] = row index for step K actions. Gap K has M[K] condition rows after step K.
  // Build enough so step N actions always have baseRow[N] (avoid undefined for long chains).
  const baseRow: number[] = [];
  baseRow[0] = 0;
  let maxGap = 0;
  maxConditionDepth.forEach((_, k) => {
    maxGap = Math.max(maxGap, k);
  });
  const maxSteps = Math.max(maxGap + 2, nodes.length);
  for (let K = 1; K <= maxSteps; K++) {
    baseRow[K] = baseRow[K - 1] + 1 + (maxConditionDepth.get(K - 1) ?? 0);
  }

  const getRow = (node: StepRowNode, actionCount: number, conditionDepth: number): number => {
    if (isActionOrEnd(node)) {
      return baseRow[actionCount] ?? actionCount;
    }
    if (actionCount === 0) {
      return conditionDepth;
    }
    const gap = actionCount - 1;
    return (baseRow[gap] ?? gap) + 1 + conditionDepth;
  };

  // --- Second pass: assign row per node (max row when multiple paths, so node is at deepest step)
  const bestRow = new Map<string, number>();
  const queue2: State[] = roots.map((r) => ({ id: r.id, actionCount: 0, conditionDepth: 0 }));

  while (queue2.length > 0) {
    const { id: nodeId, actionCount, conditionDepth } = queue2.shift()!;
    const node = nodeById.get(nodeId);
    if (!node) continue;

    const row = getRow(node, actionCount, conditionDepth);
    const currentBest = bestRow.get(nodeId);
    // Take max row so step-5 nodes don't get placed on row 2/3 when reachable by shorter path
    if (currentBest !== undefined && row <= currentBest) continue;

    bestRow.set(nodeId, row);
    stepRowMap.set(nodeId, row);
    rowTypes[row] = isActionOrEnd(node);

    const nextActionCount = isActionOrEnd(node) ? actionCount + 1 : actionCount;
    const nextConditionDepth = isActionOrEnd(node) ? 0 : conditionDepth + 1;

    for (const e of bySource.get(nodeId) ?? []) {
      if (nodeById.has(e.target)) {
        queue2.push({
          id: e.target,
          actionCount: nextActionCount,
          conditionDepth: nextConditionDepth,
        });
      }
    }
  }

  return { stepRowMap, rowTypes };
}

/** Row height constants for layout (exported for use in layoutUtils and node-postion) */
/** Space before a condition block (action row followed by condition row) */
export const ACTION_ROW_HEIGHT = 175;
/** Vertical space for wait/condition rows so the "Wait N days" nudge isn't cramped */
export const CONDITION_ROW_HEIGHT = 95;
/**
 * Gap between two consecutive action rows (no condition in between).
 * Sized to match action node max height so tall action cards have comfortable spacing.
 */
export const GAP_BETWEEN_ACTION_ROWS = 128;

/**
 * Build cumulative Y position for each row from row types.
 * Uses ACTION_ROW_HEIGHT for action rows, CONDITION_ROW_HEIGHT for condition rows,
 * and GAP_BETWEEN_ACTION_ROWS when two action rows are consecutive (no condition in between).
 */
export function getCumulativeRowHeights(rowTypes: boolean[]): number[] {
  const cumulative: number[] = [];
  let y = 0;
  cumulative[0] = 0;
  for (let r = 0; r < rowTypes.length; r++) {
    const isAction = rowTypes[r] ?? true;
    const nextIsAction = r + 1 < rowTypes.length ? (rowTypes[r + 1] ?? true) : true;
    const rowHeight = isAction ? (nextIsAction ? GAP_BETWEEN_ACTION_ROWS : ACTION_ROW_HEIGHT) : CONDITION_ROW_HEIGHT;
    y += rowHeight;
    cumulative[r + 1] = y;
  }
  return cumulative;
}
