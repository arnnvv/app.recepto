import { Node } from "@xyflow/react";
import { TemplateDrip } from "@services/api/backend/outreach";

export type NodeEditType = "added" | "removed" | "modified" | null;

export interface NodeEditInfo {
  type: NodeEditType;
  changes: string[];
}

export function detectNodeEdits(nodes: Node[], dripTemplate: TemplateDrip | null): Map<string, NodeEditInfo> {
  const editMap = new Map<string, NodeEditInfo>();

  if (!dripTemplate || !dripTemplate.nodes) {
    // All nodes are considered "added" if there's no original template
    nodes.forEach((node) => {
      if (
        node.type !== "simpleAddBtnNode" &&
        !node.id.startsWith("yes-") &&
        !node.id.startsWith("yes - ") &&
        !node.id.startsWith("no-") &&
        !node.id.startsWith("no - ") &&
        !node.id.startsWith("addBtn_")
      ) {
        editMap.set(node.id, { type: "added", changes: [] });
      }
    });
    return editMap;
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
  actualNodes.forEach((node) => {
    if (!originalNodeIds.has(node.id)) {
      editMap.set(node.id, { type: "added", changes: [] });
    }
  });

  // Find removed nodes (we can't show badges for these, but we track them)
  (dripTemplate.nodes || []).forEach((node) => {
    if (!currentNodeIds.has(node.id)) {
      editMap.set(node.id, { type: "removed", changes: [] });
    }
  });

  // Find modified nodes
  actualNodes.forEach((currentNode) => {
    if (originalNodeIds.has(currentNode.id)) {
      const originalNode = dripTemplate.nodes?.find((n) => n.id === currentNode.id);
      if (originalNode) {
        const changes: string[] = [];
        const currentData = currentNode.data as any;

        // Compare channel
        const originalChannel = originalNode.channel || "";
        const currentChannel = currentData?.channel || "";
        if (originalChannel !== currentChannel) {
          changes.push(`Channel: ${originalChannel || "None"} → ${currentChannel || "None"}`);
        }

        // Compare step type
        const originalStepType = originalNode.step_type || "";
        const currentStepType = currentData?.step_type || "";
        if (originalStepType !== currentStepType) {
          changes.push(`Step type: ${originalStepType || "None"} → ${currentStepType || "None"}`);
        }

        // Compare automation mode
        const originalAutomationMode = originalNode.automation_mode || "";
        const currentAutomationMode = currentData?.automation_mode || "";
        if (originalAutomationMode !== currentAutomationMode) {
          changes.push(`Automation: ${originalAutomationMode || "None"} → ${currentAutomationMode || "None"}`);
        }

        // Compare template ID
        const originalTemplateId = originalNode.template_config?.template_id || null;
        const currentTemplateId = currentData?.template_config?.template_id || null;
        if (originalTemplateId !== currentTemplateId) {
          changes.push("Template changed");
        }

        // Compare variable overrides
        const originalOverrides = originalNode.template_config?.variable_overrides || [];
        const currentOverrides = currentData?.template_config?.variable_overrides || [];
        if (JSON.stringify(originalOverrides) !== JSON.stringify(currentOverrides)) {
          changes.push("Variable overrides modified");
        }

        if (changes.length > 0) {
          editMap.set(currentNode.id, { type: "modified", changes });
        }
      }
    }
  });

  return editMap;
}
