import { Company, SuperadminState } from "@app/types";
import { createSlice, PayloadAction } from "@reduxjs/toolkit/react";

const initialSuperadminState: SuperadminState = {
  is_superadmin: false,
  active_company_index: 0,
};

type CompanyUpdate = {
  index?: number;
  companies: Company[];
};

const superadminSlice = createSlice({
  name: "superadmin",
  initialState: initialSuperadminState,
  reducers: {
    setIsSuperadmin: (state, action: PayloadAction<boolean>) => {
      state.is_superadmin = action.payload;
    },
    setActiveCompany: (state, action: PayloadAction<CompanyUpdate>) => {
      state.active_company_index = action.payload.index ?? 0;
      state.active_company = action.payload.companies[state.active_company_index];
    },
  },
  selectors: {
    selectActiveCompany: (state) => state.active_company,
  },
});

export const { setIsSuperadmin, setActiveCompany } = superadminSlice.actions;
export const { selectActiveCompany } = superadminSlice.selectors;
export default superadminSlice;
