import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { ApiNode, TemplateDrip, TemplateConfig, type OutreachEdgeType } from "@services/api/backend/outreach";

export type TemplateNodeMode = "edit" | "preview" | "create";

export type VariableOverride = {
  variable_name: string;
  display_name: string;
  variable_definition: string;
  source: string;
  generation_prompt: string;
  examples: string[];
  feedbacks: string[];
};

type TemplateNodeState = {
  dripTemplate: TemplateDrip | null;
  selectedNode: ApiNode | null;
  mode: TemplateNodeMode;
  isActionSelectionModalOpen: boolean;
  openTemplateSelectionModal: boolean;
  clickedAddButtonSourceId: string | null;
  /** When add btn is on a condition branch: "success" (YES) or "failure" (NO); otherwise "default". */
  clickedAddButtonEdgeType: OutreachEdgeType | null;
};

const initialTemplateNodeState: TemplateNodeState = {
  dripTemplate: null,
  selectedNode: null,
  mode: "preview",
  isActionSelectionModalOpen: false,
  openTemplateSelectionModal: false,
  clickedAddButtonSourceId: null,
  clickedAddButtonEdgeType: null,
};

const templateNodeSlice = createSlice({
  name: "templateNode",
  initialState: initialTemplateNodeState,
  reducers: {
    setOpenTemplateSelectionModal: (state, action: PayloadAction<boolean>) => {
      state.openTemplateSelectionModal = action.payload;
    },
    setIsActionSelectionModalOpen: (state, action: PayloadAction<boolean>) => {
      state.isActionSelectionModalOpen = action.payload;
    },
    setClickedAddButtonSourceId: (state, action: PayloadAction<string | null>) => {
      state.clickedAddButtonSourceId = action.payload;
    },
    setClickedAddButtonEdgeType: (state, action: PayloadAction<OutreachEdgeType | null>) => {
      state.clickedAddButtonEdgeType = action.payload;
    },
    setTemplateMode: (state, action: PayloadAction<TemplateNodeMode>) => {
      state.mode = action.payload;
    },
    setSelectedDripTemplate: (state, action: PayloadAction<TemplateDrip | null>) => {
      state.dripTemplate = action.payload;
    },
    setSelectedNode: (state, action: PayloadAction<ApiNode | null>) => {
      state.selectedNode = action.payload;
    },
    updateNodeTemplateConfig: (state, action: PayloadAction<{ nodeId: string; templateConfig: TemplateConfig }>) => {
      if (!state.dripTemplate) return;
      const nodeIndex = state.dripTemplate?.nodes.findIndex((node) => node.id === action.payload.nodeId);
      if (nodeIndex !== -1) {
        state.dripTemplate.nodes[nodeIndex].template_config = action.payload.templateConfig;
        if (state.selectedNode?.id === action.payload.nodeId) {
          state.selectedNode = state.dripTemplate.nodes[nodeIndex];
        }
      }
    },
  },
});

export const {
  setOpenTemplateSelectionModal,
  setTemplateMode,
  setSelectedNode,
  setSelectedDripTemplate,
  updateNodeTemplateConfig,
  setIsActionSelectionModalOpen,
  setClickedAddButtonSourceId,
  setClickedAddButtonEdgeType,
} = templateNodeSlice.actions;
export default templateNodeSlice;
