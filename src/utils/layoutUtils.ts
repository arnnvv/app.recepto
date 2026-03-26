import { ApiEdge, ApiNode, OutreachHandleType } from "@services/api";

const NODE_WIDTH = 300;
const NODE_HEIGHT = 150;
const MIN_GAP = 80;
const ADD_BTN_NODE_ID_PREFIX = "add-btn-";

interface TreeNode {
  id: string;
  node: ApiNode;
  children: TreeNode[];
  x: number;
  y: number;
  mod: number;
  sourceHandle?: OutreachHandleType;
}

export const calculateTreeLayout = (nodes: ApiNode[], edges: ApiEdge[]): ApiNode[] => {
  if (nodes.length === 0) return nodes;

  const nodeMap = new Map<string, ApiNode>();
  nodes.forEach((node) => nodeMap.set(node.id, { ...node }));

  const childrenMap = new Map<string, string[]>();
  const edgeMap = new Map<string, ApiEdge>(); // Map child ID to edge to track sourceHandle
  const incomingEdges = new Set<string>();

  const levelNodeCountMap = new Map<number, number>();
  const nodeYOffsetMap: Map<string, number> = new Map();

  edges.forEach((edge) => {
    incomingEdges.add(edge.target);
    const children = childrenMap.get(edge.source) || [];
    children.push(edge.target);
    childrenMap.set(edge.source, children);
    edgeMap.set(edge.target, edge);
  });

  const roots = nodes.filter((node) => !incomingEdges.has(node.id));
  const visited = new Set<string>();

  const buildTree = (nodeId: string, sourceHandle?: OutreachHandleType): TreeNode | null => {
    if (visited.has(nodeId)) return null;
    visited.add(nodeId);
    const node = nodeMap.get(nodeId);
    if (!node) return null;

    // Get child IDs and their corresponding edges
    const childIds = childrenMap.get(nodeId) || [];

    // Sort children: Success (Yes) on left, Failure (No) on right
    childIds.sort((a, b) => {
      const edgeA = edgeMap.get(a);
      const edgeB = edgeMap.get(b);
      const handleA = edgeA?.source_handle ?? undefined;
      const handleB = edgeB?.source_handle ?? undefined;

      if (handleA === "success" && handleB !== "success") return -1;
      if (handleA !== "success" && handleB === "success") return 1;
      return 0;
    });

    const childrenWithHandles = childIds.map((childId) => {
      const edge = edgeMap.get(childId);
      const handle = edge?.source_handle ?? null;
      return { childId, handle };
    });

    return {
      id: nodeId,
      node,
      children: childrenWithHandles
        .map(({ childId, handle }) => buildTree(childId, handle ?? undefined))
        .filter((n): n is TreeNode => n !== null),
      x: 0,
      y: 0,
      mod: 0,
      sourceHandle,
    };
  };

  const allTrees = roots.map((root) => buildTree(root.id)).filter((t): t is TreeNode => t !== null);

  // Same-level (horizontal spread) only for add buttons and CONDITION nodes.
  // ACTION/END on success/failure get their own row to avoid collision with other branches.
  const isSameLevelConditionChild = (child: TreeNode) => {
    const isAddButtonNode = child.node.id.startsWith(ADD_BTN_NODE_ID_PREFIX);
    if (isAddButtonNode || child.node.node_type === "CONDITION") return true;
    if (child.sourceHandle === "success" || child.sourceHandle === "failure") return false;
    return false;
  };

  // --- PASS 1: Calculate Initial X and Modifiers ---
  const firstWalk = (node: TreeNode, nodeLevel: number, nodeSubLevel: number) => {
    levelNodeCountMap.set(nodeLevel, Math.max(levelNodeCountMap.get(nodeLevel) ?? 0, nodeSubLevel));

    node.children.forEach((child) => {
      const isConditionNode = isSameLevelConditionChild(child);
      const childNodeLevel = isConditionNode ? nodeLevel : nodeLevel + 1;
      const childNodeSubLevel = isConditionNode ? nodeSubLevel + 1 : 1;
      firstWalk(child, childNodeLevel, childNodeSubLevel);
    });
  };

  // --- HELPER: Contour Collision Check ---
  const calculateOverlap = (
    leftSubtree: TreeNode,
    rightSubtree: TreeNode,
    nodeYOffsetMap: Map<string, number>
  ): number => {
    const leftContour = new Map<number, number>();
    const rightContour = new Map<number, number>();

    const getRightContour = (n: TreeNode, modSum: number) => {
      const currentX = n.x + modSum;
      const level = nodeYOffsetMap.get(n.id);
      if (level === undefined) {
        throw new Error(`Level not found for node ID: ${n.id}`);
      }
      leftContour.set(level, Math.max(leftContour.get(level) ?? -Infinity, currentX + NODE_WIDTH));
      n.children.forEach((c) => getRightContour(c, modSum + n.mod));
    };

    const getLeftContour = (n: TreeNode, modSum: number) => {
      const currentX = n.x + modSum;
      const level = nodeYOffsetMap.get(n.id);
      if (level === undefined) {
        throw new Error(`Level not found for node ID: ${n.id}`);
      }
      rightContour.set(level, Math.min(rightContour.get(level) ?? Infinity, currentX));
      n.children.forEach((c) => getLeftContour(c, modSum + n.mod));
    };

    getRightContour(leftSubtree, 0);
    getLeftContour(rightSubtree, 0);

    const rightMinLeft = rightContour.size > 0 ? Math.min(...rightContour.values()) : Infinity;

    let maxOverlap = 0;
    leftContour.forEach((rightBoundary, level) => {
      const leftBoundary = rightContour.get(level) ?? rightMinLeft;
      const gap = leftBoundary - rightBoundary;
      if (gap < MIN_GAP) {
        maxOverlap = Math.max(maxOverlap, MIN_GAP - gap);
      }
    });

    return maxOverlap;
  };

  // --- PASS 2: Finalize Positions ---
  const secondWalk = (node: TreeNode, nodeLevel: number, nodeSubLevel: number, nodeYOffsetMap: Map<string, number>) => {
    const y_offset = (levelNodeCountMap.get(nodeLevel - 1) ?? 0) + nodeSubLevel - 1;
    node.y = y_offset * NODE_HEIGHT;
    nodeYOffsetMap.set(node.id, y_offset);

    if (node.children.length === 0) {
      node.x = 0;
    } else {
      node.children.forEach((child, i) => {
        const isConditionNode = isSameLevelConditionChild(child);
        const childNodeLevel = isConditionNode ? nodeLevel : nodeLevel + 1;
        const childNodeSubLevel = isConditionNode ? nodeSubLevel + 1 : 1;
        secondWalk(child, childNodeLevel, childNodeSubLevel, nodeYOffsetMap);
        if (i > 0) {
          const leftSibling = node.children[i - 1];
          // Check the boundary overlap for ALL levels below this parent
          const overlap = calculateOverlap(leftSibling, child, nodeYOffsetMap);
          if (overlap > 0) {
            child.x += overlap;
            child.mod += overlap;
          }
        }
      });
      const firstChild = node.children[0];
      const lastChild = node.children[node.children.length - 1];
      node.x = (firstChild.x + lastChild.x) / 2;
    }
  };

  const thirdwalk = (node: TreeNode, modSum: number, treeOffset: number) => {
    node.x += modSum + treeOffset;
    node.children.forEach((child) => {
      thirdwalk(child, modSum + node.mod, treeOffset);
    });
  };

  // Run the layout
  let currentTreeX = 0;
  allTrees.forEach((tree) => {
    levelNodeCountMap.clear();
    firstWalk(tree, 0, 1);
    for (const [level, subLevel] of levelNodeCountMap.entries()) {
      levelNodeCountMap.set(level, (levelNodeCountMap.get(level - 1) ?? 0) + subLevel);
    }
    nodeYOffsetMap.clear();
    secondWalk(tree, 0, 1, nodeYOffsetMap);
    thirdwalk(tree, 0, currentTreeX);

    // Find rightmost edge of this tree for the next root node
    let treeRightEdge = 0;
    const findEdge = (n: TreeNode) => {
      treeRightEdge = Math.max(treeRightEdge, n.x + NODE_WIDTH);
      n.children.forEach(findEdge);
    };
    findEdge(tree);
    currentTreeX = treeRightEdge + MIN_GAP;
  });

  // Final Update to Nodes
  const finalNodes: ApiNode[] = [];
  const collect = (node: TreeNode) => {
    const layoutNode = nodeMap.get(node.id)!;
    layoutNode.position = { x: node.x, y: node.y + 80 };
    finalNodes.push(layoutNode);
    node.children.forEach(collect);
  };
  allTrees.forEach(collect);

  // Add disconnected nodes
  nodes.forEach((n) => {
    if (!visited.has(n.id)) {
      finalNodes.push(n);
    }
  });

  return finalNodes;
};
