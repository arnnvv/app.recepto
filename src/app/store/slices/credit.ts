import { createSlice, PayloadAction } from "@reduxjs/toolkit";

type CreditModalState = {
  modalState: "add" | "done" | "close";
};

const initialState: CreditModalState = {
  modalState: "close",
};

const creditModalSlice = createSlice({
  name: "creditModal",
  initialState,
  reducers: {
    setCreditModalState: (state, action: PayloadAction<"add" | "done" | "close">) => {
      state.modalState = action.payload;
    },
  },
  selectors: {
    selectCreditModalState: (state) => state.modalState,
  },
});

export const { setCreditModalState } = creditModalSlice.actions;
export const { selectCreditModalState } = creditModalSlice.selectors;

export default creditModalSlice;
