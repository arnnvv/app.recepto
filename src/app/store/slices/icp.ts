import { ICP, ICPPaginationMetadata } from "@app/types";
import { createSlice, PayloadAction, createSelector } from "@reduxjs/toolkit/react";
import undoable, { excludeAction, StateWithHistory } from "redux-undo";

type ICPBatch = {
  data: ICP[];
  page: number;
  metadata: ICPPaginationMetadata;
};

type ICPUpdate = {
  id: string;
  is_saved?: boolean;
};

const initialICPs: Record<number, ICP[]> = {};

type ICPFilter = {
  savedFilter?: boolean;
};

type ICPState = {
  pages: Record<number, ICP[]>;
  total: number;
  filters: ICPFilter;
};

const initialICPState: ICPState = {
  pages: initialICPs,
  total: 0,
  filters: {
    savedFilter: false,
  },
};

const icpSlice = createSlice({
  name: "icp",
  initialState: initialICPState,
  reducers: {
    updateICPBatch: (state, action: PayloadAction<ICPBatch>) => {
      state.pages[action.payload.page] = [...action.payload.data];
    },
    clearICPs: () => initialICPState,
    updateICP: (state, action: PayloadAction<ICPUpdate>) => {
      const draft = action.payload;
      for (const [_, icps] of Object.entries(state.pages)) {
        const index = icps.findIndex((i) => i.id === draft.id);
        if (index !== -1) {
          icps[index].is_saved = draft.is_saved ?? icps[index].is_saved;
          if (state.filters.savedFilter && !icps[index].is_saved) {
            icps.splice(index, 1);
            state.total -= 1;
          }
        }
      }
    },
    setICPFilter: (state, action: PayloadAction<ICPFilter>) => {
      state.filters = {
        ...state.filters,
        ...action.payload,
      };
    },
    setTotalICPs: (state, action: PayloadAction<number>) => {
      state.total = action.payload;
    },
  },
});

const undoableICPSlice = undoable(icpSlice.reducer, {
  limit: 10,
  filter: excludeAction(["updateICPBatch"]),
  groupBy: (action: PayloadAction<ICPUpdate>) => {
    if (action.type === icpSlice.actions.updateICP.type) {
      return action.payload.id.toString();
    }
    return null;
  },
});

const selectICPPagesWithHistory = createSelector(
  (state: { icpSlice: StateWithHistory<ICPState> }) => state.icpSlice.present.pages,
  (pages) => Array.from(Object.values(pages))
);

const selectTotalICPs = (state: { icpSlice: StateWithHistory<ICPState> }) => state.icpSlice.present.total;

const selectICPFilters = (state: { icpSlice: StateWithHistory<ICPState> }) => state.icpSlice.present.filters;

const canUndo = (state: { icpSlice: StateWithHistory<ICPState> }) => state.icpSlice.past.length > 0;

const canRedo = (state: { icpSlice: StateWithHistory<ICPState> }) => state.icpSlice.future.length > 0;

export const { updateICPBatch, updateICP, clearICPs, setTotalICPs, setICPFilter } = icpSlice.actions;
export { selectICPPagesWithHistory, selectTotalICPs, selectICPFilters, canUndo, canRedo };
export default undoableICPSlice;
