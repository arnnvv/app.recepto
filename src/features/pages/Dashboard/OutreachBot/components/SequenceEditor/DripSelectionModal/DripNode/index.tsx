import { useCallback, useMemo, useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import {
  ReactFlow,
  type Node,
  type Edge,
  type ReactFlowInstance,
  NodeTypes,
  EdgeTypes,
  Background,
  BackgroundVariant,
} from "@xyflow/react";
import { ZoomIn, ZoomOut, Maximize } from "lucide-react";
import "@xyflow/react/dist/style.css";
import Styles from "./index.module.scss";
import { useAppSelector } from "@store";
import { ApiEdge, ApiNode } from "@app/services/api/backend/outreach";
import CurvedEdge from "./Edges/CurvedEdge";
import ActionNode from "./Nodes/ActionNode";
import DefaultEdge from "./Edges/DefaultEdge";
import { calculateTreeLayout } from "@utils/layoutUtils";
import ConditionNode from "./Nodes/ConditionNode";
import SimpleAddBtnNode from "./Nodes/SimpleAddBtn";
import { detectNodeEdits } from "@utils/detect-node-edits";

const ADD_BTN_NODE_ID_PREFIX = "add-btn-";

const VIEWPORT_TRANSITION_DURATION_MS = 280;
/** Scale factor for initial zoomed-out view when panel opens (1 = no zoom out). */
const INITIAL_ZOOM_OUT_FACTOR = 0.68;
/** Pan the initial zoomed-out view up by this many pixels so the root node is visible. */
const INITIAL_VIEW_PAN_UP_PX = 360;
/** Duration of one node/edge reveal animation (ms), must match CSS. */
const NODE_REVEAL_DURATION_MS = 120;
/** Zoom level when settled on first node (match fitViewOptions.minZoom). */
const FINAL_ZOOM = 0.85;

type ViewportState = { x: number; y: number; zoom: number };

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function animateViewport(
  instance: ReactFlowInstance<Node, Edge>,
  from: ViewportState,
  to: ViewportState,
  durationMs: number,
  onComplete?: () => void
): () => void {
  let rafId: number;
  let cancelled = false;
  const start = performance.now();

  const tick = () => {
    if (cancelled) return;
    const elapsed = performance.now() - start;
    const t = Math.min(elapsed / durationMs, 1);
    const eased = easeInOutCubic(t);
    const x = from.x + (to.x - from.x) * eased;
    const y = from.y + (to.y - from.y) * eased;
    const zoom = from.zoom + (to.zoom - from.zoom) * eased;
    instance.setViewport({ x, y, zoom });
    if (t < 1) {
      rafId = requestAnimationFrame(tick);
    } else {
      onComplete?.();
    }
  };

  rafId = requestAnimationFrame(tick);
  return () => {
    cancelled = true;
    cancelAnimationFrame(rafId);
  };
}

function getFirstNodeTargetViewport(viewport: ViewportState, wrapperRect: DOMRect, firstNode: Node): ViewportState {
  const zoom = viewport.zoom;
  const px = firstNode.position.x;
  const py = firstNode.position.y;
  const nodeHeight =
    firstNode.measured?.height ??
    ("height" in firstNode && typeof firstNode.height === "number" ? firstNode.height : undefined);
  const h = nodeHeight ?? 88;
  const newX = wrapperRect.width / 2 - px * zoom;
  let newY = viewport.y;
  const nodeTop = newY + (py - h / 2) * zoom;
  const nodeBottom = newY + (py + h / 2) * zoom;
  const padding = 16;
  if (nodeTop < padding) newY = padding - (py - h / 2) * zoom;
  if (nodeBottom > wrapperRect.height - padding) newY = wrapperRect.height - padding - (py + h / 2) * zoom;
  return { x: newX, y: newY, zoom };
}

type ApiEdgeInput = ApiEdge & {
  data?: {
    edge_type?: string;
    delay?: { days: number; hours: number; minutes: number };
    [key: string]: unknown;
  };
  type?: string;
  sourceHandle?: string;
  targetHandle?: string;
  style?: CSSProperties;
};

export const transformEdge = (apiEdge: ApiEdgeInput): Edge => {
  const isNewFormat =
    apiEdge.data && typeof apiEdge.data === "object" && apiEdge.data !== null && "edge_type" in apiEdge.data;

  const normalizeConditionLabel = (label: string, edgeType: string): string => {
    if (edgeType === "success" || edgeType === "failure") {
      if (edgeType === "success") {
        return "YES";
      } else {
        return "NO";
      }
    }
    return label;
  };

  const getEdgeStyle = (_edgeType: string): CSSProperties => {
    return { stroke: "#cccccc", strokeWidth: 1.5 };
  };

  if (isNewFormat && apiEdge.data) {
    const edgeType = apiEdge.data.edge_type || "default";
    const reactFlowType = apiEdge.type || (edgeType === "success" || edgeType === "failure" ? edgeType : "default");
    const originalLabel = apiEdge.label || "";
    const normalizedLabel = normalizeConditionLabel(originalLabel, edgeType);
    const edgeStyle = { ...getEdgeStyle(edgeType), ...(apiEdge.style as CSSProperties | undefined) };

    return {
      id: apiEdge.id,
      source: apiEdge.source,
      target: apiEdge.target,
      type: reactFlowType,
      sourceHandle: apiEdge.sourceHandle || undefined,
      animated: apiEdge.animated || false,
      label: normalizedLabel,
      style: edgeStyle,
      data: {
        edge_type: edgeType,
        delay: apiEdge.data.delay || { days: 0, hours: 0, minutes: 0 },
        ...apiEdge.data,
      },
    };
  }

  const edgeType = apiEdge.edge_type || "default";
  const reactFlowType = edgeType === "success" || edgeType === "failure" ? edgeType : "default";
  const originalLabel = apiEdge.label || "";
  const normalizedLabel = normalizeConditionLabel(originalLabel, edgeType);
  const edgeStyle = { ...getEdgeStyle(edgeType), ...(apiEdge.style as CSSProperties | undefined) };

  return {
    id: apiEdge.id,
    source: apiEdge.source,
    target: apiEdge.target,
    type: reactFlowType,
    sourceHandle: apiEdge.source_handle || apiEdge.sourceHandle || undefined,
    animated: apiEdge.animated || false,
    label: normalizedLabel,
    style: edgeStyle,
    data: {
      edge_type: edgeType,
      delay: apiEdge.delay || { days: 0, hours: 0, minutes: 0 },
    },
  };
};

const apiNodeTypeToReactFlowType = (nodeType: ApiNode["node_type"]): string => {
  switch (nodeType) {
    case "ACTION":
      return "action";
    case "CONDITION":
      return "condition";
    case "END":
      return "action";
    case "SIMPLE_ADD_BTN":
      return "simpleAddBtnNode";
    default:
      return "action";
  }
};

const transformNode = (apiNode: ApiNode): Node => {
  if (apiNode.id.startsWith(ADD_BTN_NODE_ID_PREFIX)) {
    return {
      id: apiNode.id,
      position: apiNode.position,
      type: "simpleAddBtnNode",
      data: {
        label: apiNode.label ?? "",
        node_type: "simpleAddBtnNode",
        ...apiNode.data,
      },
    };
  }
  return {
    id: apiNode.id,
    position: apiNode.position,
    type: apiNodeTypeToReactFlowType(apiNode.node_type),
    data: {
      label: apiNode.label,
      node_type: apiNode.node_type,
      channel: apiNode.channel,
      step_type: apiNode.step_type,
      automation_mode: apiNode.automation_mode,
      template_config: apiNode.template_config,
      conditions: apiNode.conditions,
      ...apiNode.data,
    },
  };
};

function getStepNumbers(nodes: Node[], edges: Edge[]): Map<string, string> {
  const result = new Map<string, number>();
  if (nodes.length === 0) return new Map();

  const byTarget = new Map<string, Edge[]>();
  for (const e of edges) {
    if (!byTarget.has(e.target)) byTarget.set(e.target, []);
    byTarget.get(e.target)!.push(e);
  }
  const nodeById = new Map(nodes.map((n) => [n.id, n]));
  const isActionOrEnd = (n: Node) => n.type === "action" || n.type === "end";
  const roots = nodes.filter((n) => {
    const incoming = byTarget.get(n.id);
    return !incoming || incoming.length === 0;
  });
  if (roots.length === 0) return new Map();

  const bySource = new Map<string, Edge[]>();
  for (const e of edges) {
    if (!bySource.has(e.source)) bySource.set(e.source, []);
    bySource.get(e.source)!.push(e);
  }

  const minActionCount = new Map<string, number>();
  const queue: { id: string; actionCount: number }[] = roots.map((r) => ({ id: r.id, actionCount: 0 }));

  while (queue.length > 0) {
    const { id: nodeId, actionCount } = queue.shift()!;
    const node = nodeById.get(nodeId);
    if (!node) continue;
    const prev = minActionCount.get(nodeId);
    if (prev !== undefined && actionCount >= prev) continue;
    minActionCount.set(nodeId, actionCount);

    if (isActionOrEnd(node)) {
      result.set(nodeId, actionCount + 1);
    }
    const nextCount = isActionOrEnd(node) ? actionCount + 1 : actionCount;
    for (const e of bySource.get(nodeId) ?? []) {
      const target = nodeById.get(e.target);
      if (target) queue.push({ id: e.target, actionCount: nextCount });
    }
  }

  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const byStep = new Map<number, Array<{ id: string; node: Node }>>();
  for (const [id, stepNum] of result) {
    const node = nodeById.get(id);
    if (!node) continue;
    if (!byStep.has(stepNum)) byStep.set(stepNum, []);
    byStep.get(stepNum)!.push({ id, node });
  }
  const finalResult = new Map<string, string>();
  for (const [stepNum, list] of byStep) {
    const sorted = [...list].sort((a, b) => {
      const ya = a.node.position?.y ?? 0;
      const yb = b.node.position?.y ?? 0;
      if (ya !== yb) return ya - yb;
      return (a.node.position?.x ?? 0) - (b.node.position?.x ?? 0);
    });
    sorted.forEach(({ id }, i) => {
      const step = list.length === 1 ? String(stepNum) : `${stepNum}${letters[i] ?? String(i + 1)}`;
      finalResult.set(id, step);
    });
  }
  return finalResult;
}

/** BFS from root: level 0 = root, level 1 = direct children, etc. Used for row-by-row reveal animation. */
function getRevealLevels(nodes: Node[], edges: Edge[]): Map<string, number> {
  const levels = new Map<string, number>();
  if (nodes.length === 0) return levels;

  const byTarget = new Map<string, Edge[]>();
  for (const e of edges) {
    if (!byTarget.has(e.target)) byTarget.set(e.target, []);
    byTarget.get(e.target)!.push(e);
  }
  const bySource = new Map<string, Edge[]>();
  for (const e of edges) {
    if (!bySource.has(e.source)) bySource.set(e.source, []);
    bySource.get(e.source)!.push(e);
  }
  const nodeById = new Map(nodes.map((n) => [n.id, n]));

  const roots = nodes.filter((n) => !byTarget.has(n.id) || byTarget.get(n.id)!.length === 0);
  const queue: { id: string; level: number }[] = roots.map((r) => ({ id: r.id, level: 0 }));

  while (queue.length > 0) {
    const { id: nodeId, level } = queue.shift()!;
    if (levels.has(nodeId)) continue;
    levels.set(nodeId, level);
    for (const e of bySource.get(nodeId) ?? []) {
      const target = nodeById.get(e.target);
      if (target && !levels.has(e.target)) queue.push({ id: e.target, level: level + 1 });
    }
  }

  return levels;
}

const ROW_STAGGER_MS = 140;

interface TemplateNodeProps {
  onSave?: () => void;
  isSaving?: boolean;
}

const TemplateNode: React.FC<TemplateNodeProps> = () => {
  const edgeTypes: EdgeTypes = {
    default: DefaultEdge,
    curvedEdge: CurvedEdge,
    success: CurvedEdge,
    failure: CurvedEdge,
  };

  const nodeTypes: NodeTypes = {
    action: ActionNode,
    condition: ConditionNode,
    simpleAddBtnNode: SimpleAddBtnNode,
  };

  const reactFlowInstanceRef = useRef<ReactFlowInstance<Node, Edge> | null>(null);
  const flowWrapperRef = useRef<HTMLDivElement | null>(null);
  const selectedDripTemplate = useAppSelector((state) => state.templateNode.dripTemplate);
  const mode = useAppSelector((state) => state.templateNode.mode);
  const [nodes, setNodes] = useState<ApiNode[]>(selectedDripTemplate?.nodes ?? []);
  const [edges, setEdges] = useState<ApiEdge[]>(selectedDripTemplate?.edges ?? []);

  useEffect(() => {
    const templateNodes = selectedDripTemplate?.nodes ?? [];
    const templateEdges = selectedDripTemplate?.edges ?? [];

    if (mode === "preview" || mode === "edit") {
      setNodes(templateNodes);
      setEdges(templateEdges);
      return;
    }

    const realNodeIds = new Set(templateNodes.map((n) => n.id));
    const addBtnNodes: ApiNode[] = [];
    const addBtnEdges: ApiEdge[] = [];

    const makeAddBtnNode = (id: string, parent: ApiNode, offsetX: number): ApiNode => ({
      id,
      position: {
        x: (parent.position?.x ?? 0) + offsetX,
        y: (parent.position?.y ?? 0) + 200,
      },
      node_type: "ACTION",
      drip_node_id: null,
      channel: "NONE",
      step_type: "End",
      automation_mode: "AUTOMATED",
      template_config: null,
      conditions: [],
      label: "",
      data: null,
    });

    for (const node of templateNodes) {
      if (node.node_type === "CONDITION") {
        const hasSuccessToReal = templateEdges.some(
          (e) => e.source === node.id && e.edge_type === "success" && realNodeIds.has(e.target)
        );
        const hasFailureToReal = templateEdges.some(
          (e) => e.source === node.id && e.edge_type === "failure" && realNodeIds.has(e.target)
        );
        if (!hasSuccessToReal) {
          const yesNode = makeAddBtnNode(`add-btn-yes-${node.id}`, node, -100);
          addBtnNodes.push(yesNode);
          addBtnEdges.push({
            id: `edge-${node.id}-${yesNode.id}`,
            source: node.id,
            target: yesNode.id,
            source_handle: "success",
            target_handle: null,
            edge_type: "success",
            delay: { days: 0, hours: 0, minutes: 0 },
            label: "YES",
            animated: false,
          });
        }
        if (!hasFailureToReal) {
          const noNode = makeAddBtnNode(`add-btn-no-${node.id}`, node, 100);
          addBtnNodes.push(noNode);
          addBtnEdges.push({
            id: `edge-${node.id}-${noNode.id}`,
            source: node.id,
            target: noNode.id,
            source_handle: "failure",
            target_handle: null,
            edge_type: "failure",
            delay: { days: 0, hours: 0, minutes: 0 },
            label: "NO",
            animated: false,
          });
        }
      } else if (node.node_type === "ACTION" || node.node_type === "END") {
        const hasOutgoingToReal = templateEdges.some((e) => e.source === node.id && realNodeIds.has(e.target));
        if (!hasOutgoingToReal) {
          const addNode = makeAddBtnNode(`add-btn-${node.id}`, node, 0);
          addBtnNodes.push(addNode);
          addBtnEdges.push({
            id: `edge-${node.id}-${addNode.id}`,
            source: node.id,
            target: addNode.id,
            source_handle: null,
            target_handle: null,
            edge_type: "default",
            delay: { days: 0, hours: 0, minutes: 0 },
            label: "",
            animated: false,
          });
        }
      }
    }

    setNodes([...templateNodes, ...addBtnNodes]);
    setEdges([...templateEdges, ...addBtnEdges]);
  }, [selectedDripTemplate?.nodes, selectedDripTemplate?.edges, mode]);

  const transformedNodes = useMemo(() => {
    if (nodes.length === 0) return [];
    const layoutedNodes = calculateTreeLayout(nodes, edges);

    return layoutedNodes.map(transformNode);
  }, [nodes, edges]);

  const transformedEdges = useMemo(() => edges.map(transformEdge), [edges]);

  const nodeEdits = useMemo(() => {
    if (!selectedDripTemplate || !selectedDripTemplate.nodes || !Array.isArray(selectedDripTemplate.nodes)) {
      if (transformedNodes && Array.isArray(transformedNodes) && transformedNodes.length > 0) {
        return detectNodeEdits(transformedNodes, null);
      }
      return new Map();
    }
    if (!transformedNodes || !Array.isArray(transformedNodes) || transformedNodes.length === 0) {
      return new Map();
    }
    try {
      return detectNodeEdits(transformedNodes, selectedDripTemplate);
    } catch (error) {
      console.error("Error detecting node edits:", error);
      return new Map();
    }
  }, [transformedNodes, selectedDripTemplate, mode]);

  const stepNumbers = useMemo(
    () => getStepNumbers(transformedNodes, transformedEdges),
    [transformedNodes, transformedEdges]
  );

  const revealLevels = useMemo(
    () => getRevealLevels(transformedNodes, transformedEdges),
    [transformedNodes, transformedEdges]
  );

  const highlightedNodes = useMemo(() => {
    const nodesWithEdits = transformedNodes.map((node: Node) => {
      const editInfo = nodeEdits.get(node.id);
      const stepNumber = stepNumbers.get(node.id) ?? undefined;
      const revealLevel = revealLevels.get(node.id) ?? 0;
      const revealDelayMs = revealLevel * ROW_STAGGER_MS;
      const updatedNode: Node = {
        ...node,
        data: {
          ...node.data,
          ...(editInfo ? { editInfo } : {}),
          ...(stepNumber ? { stepNumber } : {}),
          revealLevel,
          revealDelayMs,
        },
      };

      let className = node.className || "";
      if (mode === "edit") {
        if (node.type === "action") {
          className = className ? `${className} editableNode` : "editableNode";
        }
      }
      updatedNode.className = className || undefined;

      return updatedNode;
    });

    return nodesWithEdits;
  }, [transformedNodes, mode, nodeEdits, stepNumbers, revealLevels]);

  const edgesForFlow = useMemo((): Edge[] => {
    return transformedEdges.map((edge) => {
      const revealLevel = revealLevels.get(edge.target) ?? 0;
      const revealDelayMs = revealLevel * ROW_STAGGER_MS;
      return {
        ...edge,
        data: { ...edge.data, revealLevel, revealDelayMs },
      };
    });
  }, [transformedEdges, revealLevels]);

  useEffect(() => {
    if (highlightedNodes.length > 0 && reactFlowInstanceRef.current) {
      let timeoutId: NodeJS.Timeout;
      const rafId = requestAnimationFrame(() => {
        timeoutId = setTimeout(() => {
          const instance = reactFlowInstanceRef.current;

          if (
            instance &&
            "updateNodeInternals" in instance &&
            typeof (instance as any).updateNodeInternals === "function"
          ) {
            const updateNodeInternals = (instance as any).updateNodeInternals as (nodeId: string) => void;

            highlightedNodes.forEach((node: Node) => {
              updateNodeInternals(node.id);
            });

            highlightedNodes
              .filter((node: Node) => node.type === "simpleAddBtnNode")
              .forEach((node: Node) => {
                updateNodeInternals(node.id);
              });
          }
        }, 50);
      });
      return () => {
        cancelAnimationFrame(rafId);
        if (timeoutId) clearTimeout(timeoutId);
      };
    }
  }, [highlightedNodes]);

  const onInit = useCallback((instance: ReactFlowInstance<Node, Edge>) => {
    reactFlowInstanceRef.current = instance;
  }, []);

  const handleZoomIn = useCallback(() => {
    reactFlowInstanceRef.current?.zoomIn();
  }, []);

  const handleZoomOut = useCallback(() => {
    reactFlowInstanceRef.current?.zoomOut();
  }, []);

  const applyFirstNodeView = useCallback(() => {
    const instance = reactFlowInstanceRef.current;
    const wrapper = flowWrapperRef.current;
    if (!instance || !wrapper || highlightedNodes.length === 0) return;
    const flowNodes = instance.getNodes();
    const firstNode = flowNodes.find((n) => !transformedEdges.some((e) => e.target === n.id)) || flowNodes[0];
    if (!firstNode?.position) return;
    const rect = wrapper.getBoundingClientRect();
    const viewport = instance.getViewport() as ViewportState;
    const target = getFirstNodeTargetViewport(viewport, rect, firstNode);
    instance.setViewport(target);
  }, [highlightedNodes, transformedEdges]);

  const handleFitView = useCallback(() => {
    if (highlightedNodes.length === 0) return;
    const instance = reactFlowInstanceRef.current;
    if (!instance) return;
    instance.fitView({ padding: 0.15, minZoom: 0.85, maxZoom: 1 });
    setTimeout(() => applyFirstNodeView(), 80);
  }, [highlightedNodes, applyFirstNodeView]);

  useEffect(() => {
    if (reactFlowInstanceRef.current && highlightedNodes.length > 0 && flowWrapperRef.current) {
      let cancelAnimation: (() => void) | undefined;
      let zoomOutTimeoutId: ReturnType<typeof setTimeout> | undefined;
      let zoomToFirstTimeoutId: ReturnType<typeof setTimeout> | undefined;
      const timeoutId = setTimeout(() => {
        const instance = reactFlowInstanceRef.current;
        const wrapper = flowWrapperRef.current;
        if (!instance || !wrapper) return;
        instance.fitView({ padding: 0.15, minZoom: 0.85, maxZoom: 1 });
        const afterFitMs = 120;
        zoomOutTimeoutId = setTimeout(() => {
          const v = instance.getViewport() as ViewportState;
          instance.setViewport({
            x: v.x,
            y: v.y + INITIAL_VIEW_PAN_UP_PX,
            zoom: v.zoom * INITIAL_ZOOM_OUT_FACTOR,
          });
          const maxRevealLevel = revealLevels.size > 0 ? Math.max(...revealLevels.values()) : 0;
          const revealEndMs = maxRevealLevel * ROW_STAGGER_MS + NODE_REVEAL_DURATION_MS;
          zoomToFirstTimeoutId = setTimeout(() => {
            const flowNodes = instance.getNodes();
            const firstNode = flowNodes.find((n) => !transformedEdges.some((e) => e.target === n.id)) || flowNodes[0];
            if (!firstNode?.position) return;
            const rect = wrapper.getBoundingClientRect();
            const from = instance.getViewport() as ViewportState;
            const to = getFirstNodeTargetViewport({ ...from, zoom: FINAL_ZOOM }, rect, firstNode);
            cancelAnimation = animateViewport(instance, from, to, VIEWPORT_TRANSITION_DURATION_MS);
          }, revealEndMs);
        }, afterFitMs);
      }, 0);
      return () => {
        clearTimeout(timeoutId);
        if (zoomOutTimeoutId !== undefined) clearTimeout(zoomOutTimeoutId);
        if (zoomToFirstTimeoutId !== undefined) clearTimeout(zoomToFirstTimeoutId);
        cancelAnimation?.();
      };
    }
  }, [highlightedNodes, transformedEdges, revealLevels]);

  // Re-fit nodes when container resizes (e.g. drawer slot opens, pushing graph left)
  useEffect(() => {
    const wrapper = flowWrapperRef.current;
    if (!wrapper) return;

    let rafId: number | undefined;
    const resizeObserver = new ResizeObserver(() => {
      rafId = requestAnimationFrame(() => {
        rafId = undefined;
        const instance = reactFlowInstanceRef.current;
        if (instance && highlightedNodes.length > 0) {
          instance.fitView({ padding: 0.15, minZoom: 0.85, maxZoom: 1 });
        }
      });
    });

    resizeObserver.observe(wrapper);
    return () => {
      resizeObserver.disconnect();
      if (rafId !== undefined) cancelAnimationFrame(rafId);
    };
  }, [highlightedNodes]);

  return (
    <>
      <div className={Styles.templateNode}>
        <div className={Styles.floatingControlBar}>
          <div className={Styles.controlGroup}>
            <button type="button" className={Styles.controlButton} onClick={handleZoomOut} aria-label="Zoom Out">
              <ZoomOut size={16} />
            </button>
            <button type="button" className={Styles.controlButton} onClick={handleZoomIn} aria-label="Zoom In">
              <ZoomIn size={16} />
            </button>
            <button type="button" className={Styles.controlButton} onClick={handleFitView} aria-label="Fit View">
              <Maximize size={16} />
            </button>
          </div>
        </div>

        <div
          ref={flowWrapperRef}
          className={[Styles.templateNodeFlow, mode === "edit" && Styles.editMode].filter(Boolean).join(" ")}
        >
          <ReactFlow
            nodes={highlightedNodes}
            edges={edgesForFlow}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            nodesDraggable={false}
            nodesConnectable={false}
            elementsSelectable={false}
            nodeOrigin={[0.5, 0.5]}
            proOptions={{ hideAttribution: true }}
            onNodeMouseEnter={() => {}}
            onInit={onInit}
            zIndexMode="auto"
            defaultEdgeOptions={{ type: "curvedEdge" }}
          >
            <Background color="#cbd5e1" variant={BackgroundVariant.Dots} gap={20} size={1.5} />
          </ReactFlow>
        </div>
      </div>
    </>
  );
};

export default TemplateNode;
