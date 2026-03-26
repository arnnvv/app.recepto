import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { ContactFilterEnum, SalesLeadStatusEnum } from "@utils/constants";

type FilterState = {
  isCampaignFilterOpen: boolean;
  campaignLocationFilter: string[];
  campaignUserFilter: string[];
  campaignLeadStatusFilter: SalesLeadStatusEnum;
  campaignContactFilter: ContactFilterEnum[];
};

const initialFilterState: FilterState = {
  isCampaignFilterOpen: false,
  campaignLocationFilter: [],
  campaignUserFilter: [],
  campaignLeadStatusFilter: SalesLeadStatusEnum.ALL,
  campaignContactFilter: [],
};

const campaignFilterSlice = createSlice({
  name: "campaignFilter",
  initialState: initialFilterState,
  reducers: {
    setCampaignFilterOpen: (state, action: PayloadAction<boolean>) => {
      state.isCampaignFilterOpen = action.payload;
    },
    setCampaignLocationFilter: (state, action: PayloadAction<string[]>) => {
      state.campaignLocationFilter = action.payload;
    },
    setCampaignUserFilter: (state, action: PayloadAction<string[]>) => {
      state.campaignUserFilter = action.payload;
    },
    setLeadStatusFilter: (state, action: PayloadAction<SalesLeadStatusEnum>) => {
      state.campaignLeadStatusFilter = action.payload;
    },
    setContactFilter: (state, action: PayloadAction<ContactFilterEnum[]>) => {
      state.campaignContactFilter = action.payload;
    },
    resetAllFilters: (state) => {
      state.campaignLocationFilter = [];
      state.campaignUserFilter = [];
      state.campaignLeadStatusFilter = SalesLeadStatusEnum.ALL;
      state.campaignContactFilter = [];
    },
    clearAllStoredFilters: () => initialFilterState,
  },
  selectors: {
    selectCampaignFilterOpen: (state) => state.isCampaignFilterOpen,
    selectCampaignFilterState: (state) => state,
    selectCampaignLocationFilter: (state) => state.campaignLocationFilter,
    selectCampaignUserFilter: (state) => state.campaignUserFilter,
    selectCampaignLeadStatusFilter: (state) => state.campaignLeadStatusFilter,
    selectCampaignContactFilter: (state) => state.campaignContactFilter,
  },
});

export const {
  setCampaignFilterOpen,
  setCampaignLocationFilter,
  setCampaignUserFilter,
  setLeadStatusFilter,
  setContactFilter,
  resetAllFilters,
  clearAllStoredFilters,
} = campaignFilterSlice.actions;

export const {
  selectCampaignFilterOpen,
  selectCampaignFilterState,
  selectCampaignLocationFilter,
  selectCampaignUserFilter,
  selectCampaignLeadStatusFilter,
  selectCampaignContactFilter,
} = campaignFilterSlice.selectors;

export default campaignFilterSlice;
