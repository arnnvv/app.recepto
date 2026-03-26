import { createSlice, PayloadAction } from "@reduxjs/toolkit";

type DowntimeState = {
  isDown: boolean;
};

const initialDowntimeState: DowntimeState = {
  isDown: false,
};

const downtimeSlice = createSlice({
  initialState: initialDowntimeState,
  name: "downtime",
  reducers: {
    setDowntime: (state, action: PayloadAction<boolean>) => {
      state.isDown = action.payload;
    },
  },
});

export const { setDowntime } = downtimeSlice.actions;
export default downtimeSlice;
