import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import type { UniboxItem } from "@features/pages/Dashboard/Unibox";

type UniboxDrawerState = {
  activeItem: UniboxItem | null;
};

const initialState: UniboxDrawerState = {
  activeItem: null,
};

const uniboxDrawerSlice = createSlice({
  name: "uniboxDrawer",
  initialState,
  reducers: {
    openUniboxDrawer: (state, action: PayloadAction<UniboxItem>) => {
      state.activeItem = action.payload;
    },
    closeUniboxDrawer: (state) => {
      state.activeItem = null;
    },
  },
});

export const { openUniboxDrawer, closeUniboxDrawer } = uniboxDrawerSlice.actions;
export default uniboxDrawerSlice;
