import React, { useMemo } from "react";
import { Info } from "lucide-react";
import Styles from "./index.module.scss";
import { TemplateDrip } from "@services/api/backend/outreach";
import { Node, Edge } from "@xyflow/react";

interface EditSummaryBadgeProps {
  nodes: Node[];
  edges: Edge[];
  dripTemplate: TemplateDrip | null;
}

interface EditSummary {
  added: number;
  removed: number;
  modified: number;
  total: number;
  details: {
    added: string[];
    removed: string[];
    modified: string[];
  };
}

const EditSummaryBadge: React.FC<EditSummaryBadgeProps> = ({ nodes, edges, dripTemplate }) => {
  const editSummary = useMemo<EditSummary | null>(() => {
    if (!dripTemplate || !dripTemplate.nodes) {
      return null;
    }

    // Filter out UI-only nodes
    const actualNodes = nodes.filter(
      (n) =>
        n.type !== "simpleAddBtnNode" &&
        !n.id.startsWith("yes-") &&
        !n.id.startsWith("yes - ") &&
        !n.id.startsWith("no-") &&
        !n.id.startsWith("no - ") &&
        !n.id.startsWith("addBtn_")
    );

    const originalNodeIds = new Set((dripTemplate.nodes || []).map((n) => n.id));
    const currentNodeIds = new Set(actualNodes.map((n) => n.id));

    // Find added nodes
    const added = actualNodes.filter((n) => !originalNodeIds.has(n.id));
    const addedIds = added.map((n) => n.id);

    // Find removed nodes
    const removed = (dripTemplate.nodes || []).filter((n) => !currentNodeIds.has(n.id));
    const removedIds = removed.map((n) => n.id);

    // Find modified nodes (exist in both but properties changed)
    const modified: string[] = [];
    actualNodes.forEach((currentNode) => {
      if (originalNodeIds.has(currentNode.id)) {
        const originalNode = dripTemplate.nodes?.find((n) => n.id === currentNode.id);
        if (originalNode) {
          // Compare key properties
          const currentData = currentNode.data as any;
          const originalChannel = originalNode.channel || "";
          const currentChannel = currentData?.channel || "";
          const originalStepType = originalNode.step_type || "";
          const currentStepType = currentData?.step_type || "";
          const originalAutomationMode = originalNode.automation_mode || "";
          const currentAutomationMode = currentData?.automation_mode || "";
          const originalTemplateId = originalNode.template_config?.template_id || null;
          const currentTemplateId = currentData?.template_config?.template_id || null;

          // Check if any property changed
          if (
            originalChannel !== currentChannel ||
            originalStepType !== currentStepType ||
            originalAutomationMode !== currentAutomationMode ||
            originalTemplateId !== currentTemplateId
          ) {
            modified.push(currentNode.id);
          }
        }
      }
    });

    const total = addedIds.length + removedIds.length + modified.length;

    if (total === 0) {
      return null;
    }

    return {
      added: addedIds.length,
      removed: removedIds.length,
      modified: modified.length,
      total,
      details: {
        added: addedIds,
        removed: removedIds,
        modified,
      },
    };
  }, [nodes, edges, dripTemplate]);

  if (!editSummary) {
    return null;
  }

  const tooltipText = `Unpublished edits: ${editSummary.total} change(s)
${editSummary.added > 0 ? `Added: ${editSummary.added}` : ""}
${editSummary.modified > 0 ? `Modified: ${editSummary.modified}` : ""}
${editSummary.removed > 0 ? `Removed: ${editSummary.removed}` : ""}`.trim();

  return (
    <div className={Styles.editSummaryBadge} title={tooltipText}>
      <Info size={16} className={Styles.infoIcon} />
      <span className={Styles.label}>Unpublished edits</span>
      <span className={Styles.count}>{editSummary.total}</span>
      <div className={Styles.tooltip}>
        <div className={Styles.tooltipContent}>
          <div className={Styles.tooltipTitle}>Unpublished sequence edits</div>
          {editSummary.added > 0 && (
            <div className={Styles.tooltipItem}>
              <span className={Styles.tooltipLabel}>Added:</span>
              <span className={Styles.tooltipValue}>{editSummary.added} node(s)</span>
            </div>
          )}
          {editSummary.modified > 0 && (
            <div className={Styles.tooltipItem}>
              <span className={Styles.tooltipLabel}>Modified:</span>
              <span className={Styles.tooltipValue}>{editSummary.modified} node(s)</span>
            </div>
          )}
          {editSummary.removed > 0 && (
            <div className={Styles.tooltipItem}>
              <span className={Styles.tooltipLabel}>Removed:</span>
              <span className={Styles.tooltipValue}>{editSummary.removed} node(s)</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EditSummaryBadge;
