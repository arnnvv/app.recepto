import React from "react";
import { Position, useEdges } from "@xyflow/react";
import { Plus } from "lucide-react";
import { BaseNode } from "../BaseNode";
import { ButtonHandle } from "../../Handler/ButtonHandler";
import Styles from "./index.module.scss";
import { useAppDispatch, useAppSelector } from "@store";
import {
  setClickedAddButtonSourceId,
  setClickedAddButtonEdgeType,
  setIsActionSelectionModalOpen,
  setOpenTemplateSelectionModal,
} from "@store/slices/template-node";
import type { OutreachEdgeType } from "@services/api/backend/outreach";
interface SimpleAddBtnNodeProps {
  id: string;
  data?: { revealDelayMs?: number };
}

const SimpleAddBtnNode = ({ id, data }: SimpleAddBtnNodeProps) => {
  const edges = useEdges();
  const dispatch = useAppDispatch();
  const selectedDripTemplate = useAppSelector((state) => state.templateNode.dripTemplate);
  const incomingEdge = edges.find((edge) => edge.target === id);
  const parentNodeId = incomingEdge?.source ?? null;
  const edgeType: OutreachEdgeType =
    (incomingEdge?.data?.edge_type as OutreachEdgeType) ??
    (incomingEdge?.type === "success" || incomingEdge?.type === "failure"
      ? (incomingEdge.type as OutreachEdgeType)
      : "default");

  const handleActionNodeAddClick = () => {
    if (parentNodeId) {
      dispatch(setClickedAddButtonSourceId(parentNodeId));
      dispatch(setClickedAddButtonEdgeType(edgeType));
    }
    if (selectedDripTemplate) {
      dispatch(setIsActionSelectionModalOpen(true));
    } else {
      dispatch(setOpenTemplateSelectionModal(true));
    }
  };

  const handleAddClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    handleActionNodeAddClick();
  };

  const revealDelayMs = typeof data?.revealDelayMs === "number" ? data.revealDelayMs : undefined;

  return (
    <BaseNode className={Styles.simpleAddBtnNode} revealDelayMs={revealDelayMs}>
      <ButtonHandle type="target" position={Position.Top} showButton={false} />
      <ButtonHandle type="source" position={Position.Bottom} showButton={false} />

      <div className={Styles.simpleAddBtnSpacer} aria-hidden="true" />
      {parentNodeId && (
        <div className={[Styles.simpleAddBtnWrapper, "nodrag", "nopan"].join(" ")}>
          <button
            onClick={handleAddClick}
            className={[Styles.simpleAddBtnButton, "nodrag", "nopan"].join(" ")}
            type="button"
          >
            <Plus size={12} />
          </button>
        </div>
      )}
    </BaseNode>
  );
};

export default SimpleAddBtnNode;
