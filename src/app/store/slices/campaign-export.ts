import { createSlice, PayloadAction } from "@reduxjs/toolkit/react";
import { RowSelectionState } from "@tanstack/react-table";

type CampaignExportState = {
  rowSelection: RowSelectionState;
  selectedLeadIds: string[];
  isSelectAllMode: boolean;
};

const initialState: CampaignExportState = {
  rowSelection: {},
  selectedLeadIds: [],
  isSelectAllMode: false,
};

const campaignExportSlice = createSlice({
  name: "campaignExport",
  initialState,
  reducers: {
    setRowSelection: (state, action: PayloadAction<RowSelectionState>) => {
      state.rowSelection = action.payload;
    },
    addSelectedLeadId: (state, action: PayloadAction<string>) => {
      if (!state.selectedLeadIds.includes(action.payload)) {
        state.selectedLeadIds.push(action.payload);
      }
    },
    removeSelectedLeadId: (state, action: PayloadAction<string>) => {
      state.selectedLeadIds = state.selectedLeadIds.filter((id) => id !== action.payload);
    },
    setSelectedLeadIds: (state, action: PayloadAction<string[]>) => {
      state.selectedLeadIds = action.payload;
    },
    clearSelection: (state) => {
      state.rowSelection = {};
      state.selectedLeadIds = [];
      state.isSelectAllMode = false;
    },
    setSelectAllMode: (state, action: PayloadAction<boolean>) => {
      state.isSelectAllMode = action.payload;
    },
    selectAllCurrentPage: (state, action: PayloadAction<{ leadIds: string[] }>) => {
      const { leadIds } = action.payload;
      const newRowSelection: RowSelectionState = {};

      leadIds.forEach((leadId, index) => {
        newRowSelection[index] = true;
        if (!state.selectedLeadIds.includes(leadId)) {
          state.selectedLeadIds.push(leadId);
        }
      });

      state.rowSelection = { ...state.rowSelection, ...newRowSelection };
    },
    deselectAllCurrentPage: (state, action: PayloadAction<{ leadIds: string[] }>) => {
      const { leadIds } = action.payload;

      leadIds.forEach((leadId, index) => {
        delete state.rowSelection[index];
        state.selectedLeadIds = state.selectedLeadIds.filter((id) => id !== leadId);
      });
    },
  },
});

export const {
  setRowSelection,
  addSelectedLeadId,
  removeSelectedLeadId,
  setSelectedLeadIds,
  clearSelection,
  selectAllCurrentPage,
  deselectAllCurrentPage,
  setSelectAllMode,
} = campaignExportSlice.actions;

export default campaignExportSlice.reducer;
