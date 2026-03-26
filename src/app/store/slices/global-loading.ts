import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export type GlobalLoadingState = {
  priorityPagesReady: boolean;
};

const initialGlobalLoadingState: GlobalLoadingState = {
  priorityPagesReady: false,
};

const globalLoadingSlice = createSlice({
  name: "globalLoading",
  initialState: initialGlobalLoadingState,
  reducers: {
    setPriorityPagesReady: (state, action: PayloadAction<boolean>) => {
      state.priorityPagesReady = action.payload;
    },
  },
});

export const { setPriorityPagesReady } = globalLoadingSlice.actions;
export default globalLoadingSlice;
