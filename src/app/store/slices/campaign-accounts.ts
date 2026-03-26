import { CampaignAccount } from "@app/types";
import { createSlice, PayloadAction, createSelector } from "@reduxjs/toolkit/react";
import { CampaignAccountBatch } from "@services/api/backend/campaign";
import undoable, { excludeAction, StateWithHistory } from "redux-undo";

const initialCampaignAccounts: Record<number, CampaignAccount[]> = {};

type CampaignAccountsFilter = {
  campaignId?: string;
  companyId?: string;
  searchQuery?: string;
};

type CampaignAccountsState = {
  pages: Record<number, CampaignAccount[]>;
  total: number;
  filters: CampaignAccountsFilter;
};

const initialCampaignAccountsState: CampaignAccountsState = {
  pages: initialCampaignAccounts,
  total: 0,
  filters: {
    searchQuery: "",
  },
};

const campaignAccountsSlice = createSlice({
  name: "campaignAccounts",
  initialState: initialCampaignAccountsState,
  reducers: {
    updateCampaignAccountBatch: (state, action: PayloadAction<CampaignAccountBatch>) => {
      state.pages[action.payload.page] = [...action.payload.data];
    },
    clearCampaignAccounts: () => initialCampaignAccountsState,
    updateCampaignAccount: (state, action: PayloadAction<Partial<CampaignAccount>>) => {
      const draft = action.payload;
      for (const [_, accounts] of Object.entries(state.pages)) {
        const index = accounts.findIndex((account) => account.lead_id === draft.id);
        if (index !== -1) {
          accounts[index] = { ...accounts[index], ...draft };
        }
      }
    },
    setCampaignAccountsFilter: (state, action: PayloadAction<CampaignAccountsFilter>) => {
      state.filters = {
        ...state.filters,
        ...action.payload,
      };
    },
    setTotalCampaignAccounts: (state, action: PayloadAction<number>) => {
      state.total = action.payload;
    },
    addCampaignAccount: (state, action: PayloadAction<CampaignAccount>) => {
      if (!state.pages[1]) {
        state.pages[1] = [action.payload];
      } else if (state.pages[1][0]?.lead_id !== action.payload.lead_id) {
        state.pages[1].unshift(action.payload);
      }
      state.total += 1;
    },
    removeCampaignAccount: (state, action: PayloadAction<string>) => {
      for (const [_, accounts] of Object.entries(state.pages)) {
        const index = accounts.findIndex((account) => account.lead_id === action.payload);
        if (index !== -1) {
          accounts.splice(index, 1);
          state.total -= 1;
          break;
        }
      }
    },
  },
});

const undoableCampaignAccountsSlice = undoable(campaignAccountsSlice.reducer, {
  limit: 10,
  filter: excludeAction(["updateCampaignAccountBatch"]),
  groupBy: (action: PayloadAction<Partial<CampaignAccount> & { id: string }>) => {
    if (action.type === campaignAccountsSlice.actions.updateCampaignAccount.type) {
      return action.payload.id;
    }
    return null;
  },
});

const selectCampaignAccountPagesWithHistory = createSelector(
  (state: any) => state.campaignAccountsSlice.present.pages as Record<number, CampaignAccount[]>,
  (pages) => Object.values(pages)
);

const selectTotalCampaignAccounts = (state: any) => state.campaignAccountsSlice.present.total;

const selectCampaignAccountsFilters = (state: any) => state.campaignAccountsSlice.present.filters;

const canUndoCampaignAccounts = (state: { campaignAccountsSlice: StateWithHistory<CampaignAccountsState> }) =>
  state.campaignAccountsSlice.past.length > 0;

const canRedoCampaignAccounts = (state: { campaignAccountsSlice: StateWithHistory<CampaignAccountsState> }) =>
  state.campaignAccountsSlice.future.length > 0;

export const {
  updateCampaignAccountBatch,
  updateCampaignAccount,
  clearCampaignAccounts,
  setTotalCampaignAccounts,
  setCampaignAccountsFilter,
  addCampaignAccount,
  removeCampaignAccount,
} = campaignAccountsSlice.actions;

export {
  selectCampaignAccountPagesWithHistory,
  selectTotalCampaignAccounts,
  selectCampaignAccountsFilters,
  canUndoCampaignAccounts,
  canRedoCampaignAccounts,
};

export default undoableCampaignAccountsSlice;
