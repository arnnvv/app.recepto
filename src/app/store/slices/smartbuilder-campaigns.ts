import { CampaignAccount } from "@app/types";
import { createSlice, PayloadAction, createSelector } from "@reduxjs/toolkit/react";
import { CampaignAccountBatch } from "@services/api/backend/campaign";
import undoable, { StateWithHistory } from "redux-undo";

const initialCampaigns: Record<number, CampaignAccount[]> = {};

type CampaignsState = {
  pages: Record<number, CampaignAccount[]>;
  total: number;
  smartBuilderIsOpen: boolean;
};

const initialCampaignsState: CampaignsState = {
  pages: initialCampaigns,
  total: 0,
  smartBuilderIsOpen: false,
};

const smartBuilderCampaignsSlice = createSlice({
  name: "smartBuilderCampaigns",
  initialState: initialCampaignsState,
  reducers: {
    updateCampaignBatch: (state, action: PayloadAction<CampaignAccountBatch>) => {
      state.pages[action.payload.page] = [...action.payload.data];
    },
    clearCampaigns: (state) => ({ ...initialCampaignsState, smartBuilderIsOpen: state.smartBuilderIsOpen }),
    setTotalCampaigns: (state, action: PayloadAction<number>) => {
      state.total = action.payload;
    },
    setSmartBuilderIsOpen: (state, action: PayloadAction<boolean>) => {
      state.smartBuilderIsOpen = action.payload;
    },
  },
});

const selectCampaignPagesWithHistory = createSelector(
  (state: { smartBuilderCampaignsSlice: StateWithHistory<CampaignsState> }) =>
    state.smartBuilderCampaignsSlice.present.pages,
  (pages) => Array.from(Object.values(pages))
);

const selectTotalCampaigns = (state: { smartBuilderCampaignsSlice: StateWithHistory<CampaignsState> }) =>
  state.smartBuilderCampaignsSlice.present.total;

const selectSmartBuilderIsOpen = (state: { smartBuilderCampaignsSlice: StateWithHistory<CampaignsState> }) =>
  state.smartBuilderCampaignsSlice.present.smartBuilderIsOpen;

export const { updateCampaignBatch, clearCampaigns, setTotalCampaigns, setSmartBuilderIsOpen } =
  smartBuilderCampaignsSlice.actions;
export { selectCampaignPagesWithHistory, selectTotalCampaigns, selectSmartBuilderIsOpen };
export default undoable(smartBuilderCampaignsSlice.reducer);
