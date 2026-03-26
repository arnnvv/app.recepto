import { createSlice, PayloadAction, createSelector } from "@reduxjs/toolkit/react";
import { OutboxConversation, OutboxConversationsResponse } from "@app/services/api/backend/outreach";
import undoable, { excludeAction, StateWithHistory } from "redux-undo";

const initialCampaignConversations: Record<number, OutboxConversation[]> = {};

type CampaignConversationsFilter = {
  campaignId?: string;
  companyId?: string;
};

type CampaignConversationsState = {
  pages: Record<number, OutboxConversation[]>;
  total: number;
  filters: CampaignConversationsFilter;
};

const initialCampaignConversationsState: CampaignConversationsState = {
  pages: initialCampaignConversations,
  total: 0,
  filters: {},
};

const campaignConversationsSlice = createSlice({
  name: "campaignConversations",
  initialState: initialCampaignConversationsState,
  reducers: {
    updateCampaignConversationBatch: (state, action: PayloadAction<OutboxConversationsResponse>) => {
      // Calculate page number from metadata if not provided
      const page = action.payload.metadata.page ?? 1;
      state.pages[page] = [...action.payload.data];
    },
    clearCampaignConversations: () => initialCampaignConversationsState,
    updateCampaignConversation: (state, action: PayloadAction<Partial<OutboxConversation>>) => {
      const draft = action.payload;
      for (const [_, conversations] of Object.entries(state.pages)) {
        const index = conversations.findIndex((conversation) => conversation.id === draft.id);
        if (index !== -1) {
          conversations[index] = { ...conversations[index], ...draft };
        }
      }
    },
    setCampaignConversationsFilter: (state, action: PayloadAction<CampaignConversationsFilter>) => {
      state.filters = {
        ...state.filters,
        ...action.payload,
      };
    },
    setTotalCampaignConversations: (state, action: PayloadAction<number>) => {
      state.total = action.payload;
    },
    addCampaignConversation: (state, action: PayloadAction<OutboxConversation>) => {
      if (!state.pages[1]) {
        state.pages[1] = [action.payload];
      } else if (state.pages[1][0]?.id !== action.payload.id) {
        state.pages[1].unshift(action.payload);
      }
      state.total += 1;
    },
    removeCampaignConversation: (state, action: PayloadAction<string>) => {
      for (const [_, conversations] of Object.entries(state.pages)) {
        const index = conversations.findIndex((conversation) => conversation.id === action.payload);
        if (index !== -1) {
          conversations.splice(index, 1);
          state.total -= 1;
          break;
        }
      }
    },
  },
});

const undoableCampaignConversationsSlice = undoable(campaignConversationsSlice.reducer, {
  limit: 10,
  filter: excludeAction(["updateCampaignConversationBatch"]),
  groupBy: (action: PayloadAction<Partial<OutboxConversation> & { id: string }>) => {
    if (action.type === campaignConversationsSlice.actions.updateCampaignConversation.type) {
      return action.payload.id;
    }
    return null;
  },
});

const selectCampaignConversationPagesWithHistory = createSelector(
  (state: any) => state.campaignConversationsSlice.present.pages,
  (pages) => Array.from(Object.values(pages))
);

const selectTotalCampaignConversations = (state: any) => state.campaignConversationsSlice.present.total;

const selectCampaignConversationsFilters = (state: any) => state.campaignConversationsSlice.present.filters;

const canUndoCampaignConversations = (state: {
  campaignConversationsSlice: StateWithHistory<CampaignConversationsState>;
}) => state.campaignConversationsSlice.past.length > 0;

const canRedoCampaignConversations = (state: {
  campaignConversationsSlice: StateWithHistory<CampaignConversationsState>;
}) => state.campaignConversationsSlice.future.length > 0;

export const {
  updateCampaignConversationBatch,
  updateCampaignConversation,
  clearCampaignConversations,
  setTotalCampaignConversations,
  setCampaignConversationsFilter,
  addCampaignConversation,
  removeCampaignConversation,
} = campaignConversationsSlice.actions;

export {
  selectCampaignConversationPagesWithHistory,
  selectTotalCampaignConversations,
  selectCampaignConversationsFilters,
  canUndoCampaignConversations,
  canRedoCampaignConversations,
};

export default undoableCampaignConversationsSlice;
