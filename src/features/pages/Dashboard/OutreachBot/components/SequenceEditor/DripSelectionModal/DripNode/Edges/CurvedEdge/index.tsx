import { BaseEdge, Edge, EdgeLabelRenderer, getBezierPath, type EdgeProps } from "@xyflow/react";
import Styles from "./index.module.scss";
import { useAppSelector, useAppDispatch } from "@store";
import { setSelectedDripTemplate } from "@store/slices/template-node";
import { Clock, Trash2 } from "lucide-react";

const formatDelay = (delayDays: number): string | null => {
  if (delayDays === 0) return null;
  if (delayDays === 1) return "1 day";
  return `${delayDays} days`;
};

export default function CurvedEdge({
  sourceX,
  sourceY,
  sourcePosition,
  targetX,
  targetY,
  targetPosition,
  markerEnd,
  style,
  label,
  data,
  ...props
}: EdgeProps) {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  const defaultStroke = style?.stroke || "#cccccc";
  const edgeStyle = {
    ...style,
    stroke: style?.stroke || defaultStroke,
    strokeWidth: style?.strokeWidth ?? 1.5,
    opacity: 1,
    visibility: "visible" as const,
  };

  const delay = data?.delay as { days?: number; hours?: number; minutes?: number } | undefined;
  const delayDays = typeof delay?.days === "number" && delay.days > 0 ? delay.days : undefined;
  const delayText = delayDays !== undefined ? formatDelay(delayDays) : null;
  const showLabel = !!(label || delayText);
  const revealDelayMs = typeof data?.revealDelayMs === "number" ? data.revealDelayMs : 0;

  const mode = useAppSelector((state) => state.templateNode.mode);
  const dispatch = useAppDispatch();
  const dripTemplate = useAppSelector((state) => state.templateNode.dripTemplate);

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();

    const nodeToDeleteId = props.target;
    if (!nodeToDeleteId) return;

    const nodeToDelete = dripTemplate?.nodes.find((n) => n.id === nodeToDeleteId);
    if (!nodeToDelete) return;

    const getAllDescendants = (startNodeId: string, allEdges: Edge[]): string[] => {
      const descendants = new Set<string>();
      const queue = [startNodeId];

      while (queue.length > 0) {
        const currentId = queue.shift()!;
        descendants.add(currentId);

        const outgoingEdges = allEdges.filter((e) => e.source === currentId);

        outgoingEdges.forEach((edge) => {
          if (!descendants.has(edge.target)) {
            queue.push(edge.target);
          }
        });
      }

      return Array.from(descendants);
    };

    const nodesToDeleteIds = getAllDescendants(nodeToDeleteId, dripTemplate?.edges ?? []);
    const nodesToDeleteSet = new Set(nodesToDeleteIds);

    if (dripTemplate) {
      dispatch(
        setSelectedDripTemplate({
          ...dripTemplate,
          nodes: dripTemplate.nodes.filter((n) => !nodesToDeleteSet.has(n.id)),
          edges: dripTemplate.edges.filter((edge) => {
            return !nodesToDeleteSet.has(edge.source) && !nodesToDeleteSet.has(edge.target);
          }),
        })
      );
    }

    if (dripTemplate) {
      const updatedDripNodes = dripTemplate.nodes.filter((n) => !nodesToDeleteSet.has(n.id));
      const updatedDripEdges = dripTemplate.edges.filter((edge) => {
        return !nodesToDeleteSet.has(edge.source) && !nodesToDeleteSet.has(edge.target);
      });

      dispatch(
        setSelectedDripTemplate({
          ...dripTemplate,
          nodes: updatedDripNodes,
          edges: updatedDripEdges,
        })
      );
    }
  };

  return (
    <>
      <g className={Styles.curvedEdgeReveal} style={{ animationDelay: `${revealDelayMs}ms` }}>
        <BaseEdge path={edgePath} markerEnd={markerEnd} style={edgeStyle} />
      </g>
      {showLabel && (
        <EdgeLabelRenderer>
          <div
            className={["nodrag", "nopan", Styles.curvedEdgeLabelContainer, Styles.curvedEdgeLabelReveal].join(" ")}
            style={{
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              zIndex: 1,
              animationDelay: `${revealDelayMs}ms`,
            }}
          >
            <div className={Styles.curvedEdgeLabel}>
              {label && <span className={Styles.curvedEdgeLabelText}>{label}</span>}
              {delayText != null && (
                <span className={Styles.curvedEdgeLabelDelay}>
                  {label ? " + " : null}
                  <Clock size={10} className={Styles.curvedEdgeLabelDelayIcon} aria-hidden />
                  {delayText}
                </span>
              )}
            </div>
          </div>
        </EdgeLabelRenderer>
      )}
      {mode === "create" && (
        <EdgeLabelRenderer>
          <div
            style={{ transform: `translate(-50%, -50%) translate(${targetX}px,${targetY - 10}px)` }}
            className={["nodrag", "nopan", Styles.curvedEdgeDeleteButtonContainer].join(" ")}
          >
            <button type="button" className={Styles.curvedEdgeDeleteButton} onClick={handleDeleteClick}>
              <Trash2 size={16} />
            </button>
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}
