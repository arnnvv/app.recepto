import { createSlice } from "@reduxjs/toolkit";
import { SHORTLIST } from "@utils/constants";

const shortlistSlice = createSlice({
  name: "shortlist",
  initialState: {
    shortlist: [] as string[],
  },
  reducers: {
    setShortlistLeadId: (state, action) => {
      state.shortlist = state.shortlist.includes(action.payload)
        ? state.shortlist.filter((id) => id !== action.payload)
        : [...state.shortlist, action.payload];
      localStorage.setItem(SHORTLIST, JSON.stringify(state.shortlist));
    },
  },
});

export const { setShortlistLeadId } = shortlistSlice.actions;
export default shortlistSlice;
