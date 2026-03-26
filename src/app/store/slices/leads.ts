import { Lead, PlayInstanceId } from "@app/types";
import { createSlice, PayloadAction, createSelector } from "@reduxjs/toolkit/react";
import { LeadBatch, LeadUpdateBody } from "@services/api";
import undoable, { excludeAction, StateWithHistory } from "redux-undo";

type LeadUpdate = Omit<LeadUpdateBody, "companyId"> & {
  campaign_name?: string;
  campaign_id?: string;
};

const initialLeads: Record<number, Lead[]> = {};

type LeadsFilter = {
  archivedFilter?: boolean;
  /** Legacy alias kept for backward compatibility. Stores a PlayInstance ID, not a CompanyPlay ID. */
  selectedPlayId: PlayInstanceId;
  /** Canonical leads filter field. Mirrors selectedPlayId for gradual migration. */
  selectedPlayInstanceId: PlayInstanceId;
};

type LeadsState = {
  pages: Record<number, Lead[]>;
  total: number;
  filters: LeadsFilter;
};

type LeadsFilterUpdate = Partial<LeadsFilter>;

const initialLeadsState: LeadsState = {
  pages: initialLeads,
  total: 0,
  filters: {
    archivedFilter: false,
    selectedPlayId: "",
    selectedPlayInstanceId: "",
  },
};

const resolveSelectedPlayInstanceId = (filters: LeadsFilterUpdate, currentFilters: LeadsFilter): PlayInstanceId => {
  if (filters.selectedPlayInstanceId !== undefined) {
    return filters.selectedPlayInstanceId;
  }
  if (filters.selectedPlayId !== undefined) {
    return filters.selectedPlayId;
  }
  return currentFilters.selectedPlayInstanceId;
};

const syncSelectedPlayInstanceId = (filters: LeadsFilter, selectedPlayInstanceId: PlayInstanceId): LeadsFilter => ({
  ...filters,
  selectedPlayId: selectedPlayInstanceId,
  selectedPlayInstanceId,
});

const leadsSlice = createSlice({
  name: "leads",
  initialState: initialLeadsState,
  reducers: {
    updateLeadBatch: (state, action: PayloadAction<LeadBatch>) => {
      state.pages[action.payload.page] = [...action.payload.data];
    },
    clearLeads: () => initialLeadsState,
    updateLead: (state, action: PayloadAction<LeadUpdate>) => {
      const draft = action.payload;
      for (const [_, leads] of Object.entries(state.pages)) {
        const index = leads.findIndex((l) => l.id === draft.id);
        if (index !== -1) {
          leads[index].is_shortlisted = draft.is_shortlisted ?? leads[index].is_shortlisted;
          leads[index].shortlisted_status = draft.shortlisted_status ?? leads[index].shortlisted_status;
          leads[index].is_contacted = draft.is_contacted ?? leads[index].is_contacted;
          leads[index].is_archived = draft.is_archived ?? leads[index].is_archived;
          leads[index].feedback = draft.feedback ?? leads[index].feedback;
          // TODO: handle campaign update from enriched details
          if (draft.campaign_name) {
            leads[index].campaign = {
              name: draft.campaign_name,
              type: "manual",
              id: draft.campaign_id ?? "",
            };
          }
          if (!state.filters.archivedFilter && draft.is_archived) {
            leads.splice(index, 1);
            state.total -= 1;
          }
          if (state.filters.archivedFilter && !draft.is_archived) {
            leads.splice(index, 1);
            state.total -= 1;
          }
        }
      }
    },
    setLeadsFilter: (state, action: PayloadAction<LeadsFilterUpdate>) => {
      const selectedPlayInstanceId = resolveSelectedPlayInstanceId(action.payload, state.filters);
      state.filters = {
        ...state.filters,
        ...action.payload,
        selectedPlayId: selectedPlayInstanceId,
        selectedPlayInstanceId,
      };
    },
    setSelectedPlayId: (state, action: PayloadAction<PlayInstanceId>) => {
      state.filters = syncSelectedPlayInstanceId(state.filters, action.payload);
    },
    setSelectedPlayInstanceId: (state, action: PayloadAction<PlayInstanceId>) => {
      state.filters = syncSelectedPlayInstanceId(state.filters, action.payload);
    },
    clearPlayIdFilter: (state) => {
      state.filters = syncSelectedPlayInstanceId(state.filters, "");
    },
    setTotalLeads: (state, action: PayloadAction<number>) => {
      state.total = action.payload;
    },
  },
});

const undoableLeadsSlice = undoable(leadsSlice.reducer, {
  limit: 10,
  filter: excludeAction(["updateLeadBatch"]),
  groupBy: (action: PayloadAction<LeadUpdate>) => {
    if (action.type === leadsSlice.actions.updateLead.type) {
      return action.payload.id.toString();
    }
    return null;
  },
});

const selectLeadPagesWithHistory = createSelector(
  (state: { leadsSlice: StateWithHistory<LeadsState> }) => state.leadsSlice.present.pages,
  (pages) => Array.from(Object.values(pages))
);

const selectTotalLeads = (state: { leadsSlice: StateWithHistory<LeadsState> }) => state.leadsSlice.present.total;

const selectLeadsFilters = (state: { leadsSlice: StateWithHistory<LeadsState> }) => state.leadsSlice.present.filters;

/** Legacy selector. Prefer selectSelectedPlayInstanceId in new code. */
const selectSelectedPlayId = (state: { leadsSlice: StateWithHistory<LeadsState> }) =>
  state.leadsSlice.present.filters.selectedPlayId;

/** Selected PlayInstance ID for filtering. Canonical selector for the leads slice. */
const selectSelectedPlayInstanceId = (state: { leadsSlice: StateWithHistory<LeadsState> }) =>
  state.leadsSlice.present.filters.selectedPlayInstanceId;

const canUndo = (state: { leadsSlice: StateWithHistory<LeadsState> }) => state.leadsSlice.past.length > 0;

const canRedo = (state: { leadsSlice: StateWithHistory<LeadsState> }) => state.leadsSlice.future.length > 0;

export const {
  updateLeadBatch,
  updateLead,
  clearLeads,
  setTotalLeads,
  setLeadsFilter,
  setSelectedPlayId,
  setSelectedPlayInstanceId,
  clearPlayIdFilter,
} = leadsSlice.actions;
export {
  selectLeadPagesWithHistory,
  selectTotalLeads,
  selectLeadsFilters,
  selectSelectedPlayId,
  selectSelectedPlayInstanceId,
  canUndo,
  canRedo,
};
export default undoableLeadsSlice;
