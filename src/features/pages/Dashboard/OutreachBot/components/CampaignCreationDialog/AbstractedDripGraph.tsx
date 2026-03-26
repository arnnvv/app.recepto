import React, { useMemo, useRef, useCallback } from "react";
import {
  ReactFlow,
  Background,
  MarkerType,
  type Node,
  type Edge,
  type ReactFlowInstance,
  Handle,
  Position,
} from "@xyflow/react";
import { Check, Loader2, ZoomIn, ZoomOut, Maximize } from "lucide-react";
import "@xyflow/react/dist/style.css";
import type { DripNode, DripEdge } from "@app/services/api/backend/outreach";
import Styles from "./index.module.scss";

type AbstractedDripGraphProps = {
  dripNodes: DripNode[];
  dripEdges: DripEdge[];
  generatedNodeIds: Set<string>;
  isGenerating: boolean;
  getChannelIcon: (channel: string) => React.ReactNode;
};

// Custom Node for ACTION nodes
const DripAbstractActionNode = ({
  data,
}: {
  data: {
    channel: string;
    isGenerated: boolean;
    isGenerating: boolean;
    getChannelIcon: (channel: string) => React.ReactNode;
  };
}) => {
  return (
    <div className={Styles.dripAbstractNode}>
      <Handle type="target" position={Position.Top} className={Styles.dripAbstractHandle} />
      <div className={Styles.dripAbstractNodeIcon}>{data.getChannelIcon(data.channel)}</div>
      <div className={Styles.dripAbstractNodeStatus}>
        {data.isGenerated ? (
          <Check size={16} strokeWidth={3} className={Styles.dripAbstractNodeStatusDone} />
        ) : data.isGenerating ? (
          <Loader2 size={16} strokeWidth={3} className={Styles.dripAbstractNodeStatusLoading} />
        ) : (
          <div className={Styles.dripAbstractNodeStatusPending} />
        )}
      </div>
      <Handle type="source" position={Position.Bottom} className={Styles.dripAbstractHandle} />
    </div>
  );
};

// Custom Node for non-action nodes (Delays, Conditions)
const DripAbstractDotNode = () => {
  return (
    <div className={Styles.dripAbstractDotNode}>
      <Handle type="target" position={Position.Top} className={Styles.dripAbstractHandleHidden} />
      <div className={Styles.dripAbstractDotInner} />
      <Handle type="source" position={Position.Bottom} className={Styles.dripAbstractHandleHidden} />
    </div>
  );
};

// Custom Node for start/end nodes
const DripAbstractTerminalNode = ({ data }: { data: { isEnd?: boolean } }) => {
  return (
    <div className={Styles.dripAbstractTerminalNode}>
      {!data.isEnd && <Handle type="source" position={Position.Bottom} className={Styles.dripAbstractHandleHidden} />}
      {data.isEnd && <Handle type="target" position={Position.Top} className={Styles.dripAbstractHandleHidden} />}
      <div className={Styles.dripAbstractTerminalInner} />
    </div>
  );
};

const nodeTypes = {
  actionNode: DripAbstractActionNode,
  dotNode: DripAbstractDotNode,
  terminalNode: DripAbstractTerminalNode,
};

export const AbstractedDripGraph: React.FC<AbstractedDripGraphProps> = ({
  dripNodes,
  dripEdges,
  generatedNodeIds,
  isGenerating,
  getChannelIcon,
}) => {
  const nodes: Node[] = useMemo(() => {
    // Collect and sort unique Y coordinates
    const yValues = dripNodes.map((n) => n.position?.y || 0).sort((a, b) => a - b);
    const yLevels: number[][] = [];
    for (const y of yValues) {
      if (yLevels.length === 0 || y - yLevels[yLevels.length - 1][0] > 50) {
        yLevels.push([y]);
      } else {
        yLevels[yLevels.length - 1].push(y);
      }
    }
    const yMap = new Map<number, number>();
    yLevels.forEach((level, i) => {
      level.forEach((y) => yMap.set(y, i * 110));
    });

    // Collect and sort unique X coordinates
    const xValues = dripNodes.map((n) => n.position?.x || 0).sort((a, b) => a - b);
    const xLevels: number[][] = [];
    for (const x of xValues) {
      if (xLevels.length === 0 || x - xLevels[xLevels.length - 1][0] > 50) {
        xLevels.push([x]);
      } else {
        xLevels[xLevels.length - 1].push(x);
      }
    }
    const xMap = new Map<number, number>();
    xLevels.forEach((level, i) => {
      level.forEach((x) => xMap.set(x, i * 140));
    });

    return dripNodes.map((n) => {
      const nodeType = String(n.node_type || "").toLowerCase();
      const isAction = nodeType === "action" || nodeType === "email" || nodeType.includes("linkedin");
      const isTrigger = nodeType === "trigger";
      const isEnd = nodeType === "end";

      let type = "dotNode";
      if (isAction) type = "actionNode";
      else if (isTrigger || isEnd) type = "terminalNode";

      return {
        id: n.id,
        position: {
          x: xMap.get(n.position?.x || 0) || 0,
          y: yMap.get(n.position?.y || 0) || 0,
        },
        type,
        data: {
          channel: String(n.channel || "default").toLowerCase(),
          isEnd,
          isGenerated: generatedNodeIds.has(n.id),
          isGenerating: isGenerating && !generatedNodeIds.has(n.id) && isAction,
          getChannelIcon,
        },
      };
    });
  }, [dripNodes, generatedNodeIds, isGenerating, getChannelIcon]);

  const edges: Edge[] = useMemo(() => {
    return dripEdges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      type: "smoothstep",
      animated: isGenerating, // Animate edges during generation
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: "#cbd5e1",
      },
      style: { stroke: "#cbd5e1", strokeWidth: 2 },
    }));
  }, [dripEdges, isGenerating]);

  const reactFlowInstanceRef = useRef<ReactFlowInstance<Node, Edge> | null>(null);
  const onInit = useCallback((instance: ReactFlowInstance<Node, Edge>) => {
    reactFlowInstanceRef.current = instance;
  }, []);
  const handleZoomIn = useCallback(() => {
    reactFlowInstanceRef.current?.zoomIn();
  }, []);
  const handleZoomOut = useCallback(() => {
    reactFlowInstanceRef.current?.zoomOut();
  }, []);
  const handleFitView = useCallback(() => {
    reactFlowInstanceRef.current?.fitView({ padding: 0.1, maxZoom: 2, minZoom: 0.1 });
  }, []);

  const zoomControlsClassName = Styles.abstractedDripGraphZoomControls;
  const zoomBtnClassName = Styles.abstractedDripGraphZoomBtn;

  return (
    <div className={Styles.abstractedDripGraphContainer}>
      <div className={zoomControlsClassName}>
        <button type="button" className={zoomBtnClassName} onClick={handleZoomIn} aria-label="Zoom In">
          <ZoomIn size={18} />
        </button>
        <button type="button" className={zoomBtnClassName} onClick={handleZoomOut} aria-label="Zoom Out">
          <ZoomOut size={18} />
        </button>
        <button type="button" className={zoomBtnClassName} onClick={handleFitView} aria-label="Fit View">
          <Maximize size={18} />
        </button>
      </div>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.1, maxZoom: 2, minZoom: 0.1 }}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        zoomOnScroll
        zoomOnPinch
        panOnDrag
        onInit={onInit}
        proOptions={{ hideAttribution: true }}
      >
        <Background color="#cbd5e1" gap={16} size={1} />
      </ReactFlow>
    </div>
  );
};
