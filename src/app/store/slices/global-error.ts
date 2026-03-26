import { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import { createSlice, PayloadAction, SerializedError } from "@reduxjs/toolkit/react";

type GlobalErrorState = {
  error?: FetchBaseQueryError | SerializedError;
};

const initialGlobalErrorState: GlobalErrorState = {};

// TODO: Implement a slice for more than one error
const globalErrorSlice = createSlice({
  initialState: initialGlobalErrorState,
  name: "error",
  reducers: {
    setError: (state, action: PayloadAction<GlobalErrorState["error"]>) => {
      state.error = action.payload;
    },
    clearError: (state) => {
      delete state.error;
    },
  },
});

export const { setError, clearError } = globalErrorSlice.actions;
export default globalErrorSlice;
