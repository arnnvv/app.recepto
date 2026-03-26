import { CampaignInfo } from "@app/types";
import { createSlice, PayloadAction } from "@reduxjs/toolkit";

const initialState: Partial<CampaignInfo> = {};

const activeCampaignSlice = createSlice({
  name: "activeCampaign",
  initialState,

  reducers: {
    setActiveCampaign: (state, action: PayloadAction<CampaignInfo>) => {
      state.id = action.payload.id;
      state.name = action.payload.name;
    },
  },
});

export const { setActiveCampaign } = activeCampaignSlice.actions;
export default activeCampaignSlice;
