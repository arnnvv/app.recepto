import { BaseEdge, EdgeLabelRenderer, getSmoothStepPath, useReactFlow, type EdgeProps } from "@xyflow/react";
import { Trash2 } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@store";
import Styles from "./index.module.scss";
import { setSelectedDripTemplate } from "@store/slices/template-node";

export default function DefaultEdge({
  id,
  target,
  sourceX,
  sourceY,
  targetX,
  targetY,
  markerEnd,
  style,
  label,
  data,
}: EdgeProps) {
  const dispatch = useAppDispatch();
  const mode = useAppSelector((state) => state.templateNode.mode);
  const selectedDripTemplate = useAppSelector((state) => state.templateNode.dripTemplate);

  const { deleteElements } = useReactFlow();
  const [edgePath] = getSmoothStepPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
  });

  const labelX = (sourceX + targetX) / 2;
  const labelY = (sourceY + targetY) / 2;

  const edgeStyle = {
    strokeWidth: 1.5,
    stroke: style?.stroke || "#cccccc",
    ...style,
  };

  const revealDelayMs = typeof data?.revealDelayMs === "number" ? data.revealDelayMs : 0;

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (id && target) {
      const findDependentNodes = (nodeId: string, visited: Set<string>): string[] => {
        if (visited.has(nodeId)) return [];
        visited.add(nodeId);

        const dependentNodes: string[] = [nodeId];

        const outgoingEdges = selectedDripTemplate?.edges.filter((edge) => edge.source === nodeId);

        for (const edge of outgoingEdges ?? []) {
          const childNodes = findDependentNodes(edge.target, visited);
          dependentNodes.push(...childNodes);
        }

        return dependentNodes;
      };

      const nodesToDeleteIds = findDependentNodes(target, new Set<string>());

      const updatedEdges = selectedDripTemplate?.edges.filter(
        (edge) => edge.id !== id && !nodesToDeleteIds.includes(edge.source) && !nodesToDeleteIds.includes(edge.target)
      );

      const updatedNodes = selectedDripTemplate?.nodes.filter((node) => !nodesToDeleteIds.includes(node.id));

      if (selectedDripTemplate) {
        dispatch(
          setSelectedDripTemplate({
            ...selectedDripTemplate,
            nodes: updatedNodes ?? [],
            edges: updatedEdges ?? [],
          })
        );
      }

      const nodesToDelete = selectedDripTemplate?.nodes.filter((node) => nodesToDeleteIds.includes(node.id));
      deleteElements({ nodes: nodesToDelete, edges: [{ id }] });
    }
  };

  return (
    <>
      <g className={Styles.defaultEdgeReveal} style={{ animationDelay: `${revealDelayMs}ms` }}>
        <BaseEdge path={edgePath} markerEnd={markerEnd} style={edgeStyle} />
      </g>
      {label && (
        <EdgeLabelRenderer>
          <div
            className={["nodrag", "nopan", Styles.defaultEdgeLabelContainer, Styles.defaultEdgeLabelReveal].join(" ")}
            style={{
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              animationDelay: `${revealDelayMs}ms`,
            }}
          >
            <div className={Styles.defaultEdgeLabel}>{label}</div>
          </div>
        </EdgeLabelRenderer>
      )}
      {mode === "create" && (
        <EdgeLabelRenderer>
          <div
            className={["nodrag", "nopan", Styles.defaultEdgeDeleteButtonContainer].join(" ")}
            style={{
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY + 25}px)`,
            }}
          >
            <button
              type="button"
              className={Styles.defaultEdgeDeleteButton}
              onClick={handleDeleteClick}
              aria-label="Delete edge"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}
