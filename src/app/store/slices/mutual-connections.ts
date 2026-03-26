import type { MutualConnectionsResult } from "@services/api/backend/mutual-connections";
import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export type MergedMutualResult = MutualConnectionsResult[];

type MutualConnectionsState = {
  byLeadId: Record<string, MergedMutualResult>;
  /** Per-username mutual count: leadId -> username -> count */
  countByUsername: Record<string, Record<string, number>>;
};

const initialState: MutualConnectionsState = {
  byLeadId: {},
  countByUsername: {},
};

/** Stable empty object for selectors to avoid "different result" rerender warnings */
const EMPTY_COUNT_MAP: Record<string, number> = {};

const mutualConnectionsSlice = createSlice({
  name: "mutualConnections",
  initialState,
  reducers: {
    setMutualConnectionsForLead: (
      state,
      action: PayloadAction<{ leadId: string; data: MergedMutualResult; countByUsername?: Record<string, number> }>
    ) => {
      state.byLeadId[action.payload.leadId] = action.payload.data;
      if (action.payload.countByUsername) {
        state.countByUsername[action.payload.leadId] = action.payload.countByUsername;
      }
    },
    clearMutualConnectionsForLead: (state, action: PayloadAction<string>) => {
      delete state.byLeadId[action.payload];
      delete state.countByUsername[action.payload];
    },
  },
  selectors: {
    selectMutualConnectionsForLead: (state: MutualConnectionsState, leadId: string) => {
      return state.byLeadId[leadId];
    },
    selectMutualConnectionsCountByUsername: (state: MutualConnectionsState, leadId?: string, username?: string) => {
      if (!leadId || !username) return 0;
      return state.countByUsername?.[leadId]?.[username] ?? 0;
    },
    selectMutualConnectionsCountByUsernameMap: (state: MutualConnectionsState, leadId?: string) => {
      if (!leadId) return EMPTY_COUNT_MAP;
      return state.countByUsername?.[leadId] ?? EMPTY_COUNT_MAP;
    },
    selectMutualConnectionsTotalCount: (state: MutualConnectionsState, leadId?: string) => {
      const data = leadId && state.byLeadId ? state.byLeadId[leadId] : undefined;
      if (!data) return 0;
      const seen = new Set<string>();
      let count = 0;
      data.forEach((result) => {
        result.mutual_connections?.forEach((m) => {
          if (!seen.has(m.id)) {
            seen.add(m.id);
            count++;
          }
        });
      });
      return count;
    },
  },
});

export const { setMutualConnectionsForLead, clearMutualConnectionsForLead } = mutualConnectionsSlice.actions;
export const {
  selectMutualConnectionsForLead,
  selectMutualConnectionsTotalCount,
  selectMutualConnectionsCountByUsername,
  selectMutualConnectionsCountByUsernameMap,
} = mutualConnectionsSlice.selectors;
export default mutualConnectionsSlice;
