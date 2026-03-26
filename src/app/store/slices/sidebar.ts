import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface SidebarState {
  isCollapsed: boolean;
}

const initialState: SidebarState = {
  isCollapsed: false,
};

const sidebarSlice = createSlice({
  name: "sidebar",
  initialState,
  reducers: {
    toggleSidebar: (state) => {
      state.isCollapsed = !state.isCollapsed;
    },
    setSidebarCollapsed: (state, action: PayloadAction<boolean>) => {
      state.isCollapsed = action.payload;
    },
    collapseSidebar: (state) => {
      state.isCollapsed = true;
    },
    expandSidebar: (state) => {
      state.isCollapsed = false;
    },
  },
  selectors: {
    selectIsSidebarCollapsed: (state) => state.isCollapsed,
  },
});

export const { toggleSidebar, setSidebarCollapsed, collapseSidebar, expandSidebar } = sidebarSlice.actions;
export const { selectIsSidebarCollapsed } = sidebarSlice.selectors;

export default sidebarSlice;
