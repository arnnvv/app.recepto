import { createSlice, PayloadAction } from "@reduxjs/toolkit/react";
import {
  DurationOptionEnums,
  NetworkOptionEnums,
  StatusOptionsEnums,
  ScoreOptionEnums,
  SignalTypeEnum,
  SalesLeadStatusEnum,
  CRMSortByOptions,
  CRMSortByOrder,
  WatchlistOptionsEnum,
  LeadFilterOptionsEnum,
  QualifiedLeadViewEnum,
} from "@utils/constants";

const LOCATION_FILTER_KEY = "location_filter";
const NEW_STATUS_FILTER_KEY = "new_status_filter";
const DURATION_FILTER_KEY = "duration_filter";
const NETWORK_FILTER_KEY = "network_filter";
const SCORE_FILTER_KEY = "score_filter";
const SALES_LEAD_STATUS_KEY = "sales_lead_status";
const SIGNAL_TYPE_KEY = "signal_type";

export type SmartBuilderCampaignId = string;

const loadFromStorage = <T>(key: string, defaultValue: T): T => {
  try {
    const serializedValue = localStorage.getItem(key);
    if (serializedValue) {
      return JSON.parse(serializedValue);
    }
  } catch (e) {
    console.error(`Error loading ${key} from localStorage:`, e);
  }
  return defaultValue;
};

const saveToStorage = <T>(key: string, value: T) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error(`Error saving ${key} to localStorage:`, e);
  }
};

const loadLocationFilterFromStorage = (): string[] => loadFromStorage<string[]>(LOCATION_FILTER_KEY, []);

const loadNewStatusFilterFromStorage = (): StatusOptionsEnums =>
  loadFromStorage<StatusOptionsEnums>(NEW_STATUS_FILTER_KEY, StatusOptionsEnums.NO_DISLIKED);

const loadDurationFilterFromStorage = (): DurationOptionEnums =>
  loadFromStorage<DurationOptionEnums>(DURATION_FILTER_KEY, DurationOptionEnums.ALL);

const loadNetworkFilterFromStorage = (): NetworkOptionEnums =>
  loadFromStorage<NetworkOptionEnums>(NETWORK_FILTER_KEY, NetworkOptionEnums.ALL);

const loadScoreFilterFromStorage = (): ScoreOptionEnums =>
  loadFromStorage<ScoreOptionEnums>(SCORE_FILTER_KEY, ScoreOptionEnums.GREAT);

const loadSalesLeadStatusFromStorage = (): SalesLeadStatusEnum =>
  loadFromStorage<SalesLeadStatusEnum>(SALES_LEAD_STATUS_KEY, SalesLeadStatusEnum.ALL);

const loadSignalTypeFromStorage = (): SignalTypeEnum =>
  loadFromStorage<SignalTypeEnum>(SIGNAL_TYPE_KEY, SignalTypeEnum.SALES_SIGNAL);

type FilterState = {
  newStatusFilter: StatusOptionsEnums;
  durationFilter: DurationOptionEnums;
  networkFilter: NetworkOptionEnums;
  scoreFilter: ScoreOptionEnums;
  locationFilter: string[];
  active: boolean;
  searchQuery?: string;
  salesLeadStatus: SalesLeadStatusEnum;
  currentSalesLeadPage: number;
  signalType: SignalTypeEnum;
  crmSortBy: CRMSortByOptions;
  crmSortOrder: CRMSortByOrder;
  watchlistFilter: WatchlistOptionsEnum;
  leadFilterOptions: LeadFilterOptionsEnum | "";
  smartBuilderCampaignId: SmartBuilderCampaignId;
  qualifiedLeadViewFilter: QualifiedLeadViewEnum;
};

const initialFilterState: FilterState = {
  newStatusFilter: loadNewStatusFilterFromStorage(),
  durationFilter: loadDurationFilterFromStorage(),
  networkFilter: loadNetworkFilterFromStorage(),
  scoreFilter: loadScoreFilterFromStorage(),
  locationFilter: loadLocationFilterFromStorage(),
  active: false,
  searchQuery: "",
  salesLeadStatus: loadSalesLeadStatusFromStorage(),
  signalType: loadSignalTypeFromStorage(),
  currentSalesLeadPage: 1,
  crmSortBy: CRMSortByOptions.CREATED_AT,
  crmSortOrder: CRMSortByOrder.DESC,
  watchlistFilter: WatchlistOptionsEnum.MY_NETWORK,
  smartBuilderCampaignId: "",
  qualifiedLeadViewFilter: QualifiedLeadViewEnum.SCOUT,
  leadFilterOptions: "",
};

const filterSlice = createSlice({
  name: "filter",
  initialState: initialFilterState,
  reducers: {
    setNewStatusFilter: (state, action: PayloadAction<StatusOptionsEnums>) => {
      state.newStatusFilter = action.payload;
      saveToStorage(NEW_STATUS_FILTER_KEY, action.payload);
    },
    setDurationFilter: (state, action: PayloadAction<DurationOptionEnums>) => {
      state.durationFilter = action.payload;
      saveToStorage(DURATION_FILTER_KEY, action.payload);
    },
    setNetworkFilter: (state, action: PayloadAction<NetworkOptionEnums>) => {
      state.networkFilter = action.payload;
      saveToStorage(NETWORK_FILTER_KEY, action.payload);
    },
    setScoreFilter: (state, action: PayloadAction<ScoreOptionEnums>) => {
      state.scoreFilter = action.payload;
      saveToStorage(SCORE_FILTER_KEY, action.payload);
    },
    setLocationFilter: (state, action: PayloadAction<string[]>) => {
      state.locationFilter = action.payload;
      saveToStorage(LOCATION_FILTER_KEY, action.payload);
    },
    setFilterActiveState: (state, action: PayloadAction<boolean>) => {
      state.active = action.payload;
    },
    setSearchQuery: (state, action: PayloadAction<string>) => {
      state.searchQuery = action.payload;
    },
    setSignalType: (state, action: PayloadAction<SignalTypeEnum>) => {
      state.signalType = action.payload;
      saveToStorage(SIGNAL_TYPE_KEY, action.payload);
    },
    setSalesLeadStatus: (state, action: PayloadAction<SalesLeadStatusEnum>) => {
      state.salesLeadStatus = action.payload;
      saveToStorage(SALES_LEAD_STATUS_KEY, action.payload);
      state.currentSalesLeadPage = initialFilterState.currentSalesLeadPage;
    },
    setSalesLeadPage: (state, action: PayloadAction<number>) => {
      state.currentSalesLeadPage = action.payload;
    },
    resetSalesLeadPage: (state) => {
      state.currentSalesLeadPage = initialFilterState.currentSalesLeadPage;
      state.salesLeadStatus = initialFilterState.salesLeadStatus;
      saveToStorage(SALES_LEAD_STATUS_KEY, initialFilterState.salesLeadStatus);
    },
    setCrmSortBy: (state, action: PayloadAction<CRMSortByOptions>) => {
      state.crmSortBy = action.payload;
    },
    setCrmSortOrder: (state, action: PayloadAction<CRMSortByOrder>) => {
      state.crmSortOrder = action.payload;
    },
    setWatchlistFilter: (state, action: PayloadAction<WatchlistOptionsEnum>) => {
      state.watchlistFilter = action.payload;
    },
    setSmartBuilderCampaignId: (state, action: PayloadAction<SmartBuilderCampaignId>) => {
      state.smartBuilderCampaignId = action.payload;
    },
    setQualifiedLeadViewFilter: (state, action: PayloadAction<QualifiedLeadViewEnum>) => {
      state.qualifiedLeadViewFilter = action.payload;
    },
    setLeadFilterOptions: (state, action: PayloadAction<LeadFilterOptionsEnum | "">) => {
      state.leadFilterOptions = action.payload;
    },
    resetAllFilters: (state) => {
      state.durationFilter = DurationOptionEnums.ALL;
      state.networkFilter = NetworkOptionEnums.ALL;
      state.scoreFilter = ScoreOptionEnums.GREAT;
      state.newStatusFilter = StatusOptionsEnums.ALL;
      state.salesLeadStatus = SalesLeadStatusEnum.ALL;
      state.signalType = SignalTypeEnum.SALES_SIGNAL;
      state.locationFilter = [];

      saveToStorage(DURATION_FILTER_KEY, DurationOptionEnums.ALL);
      saveToStorage(NETWORK_FILTER_KEY, NetworkOptionEnums.ALL);
      saveToStorage(SCORE_FILTER_KEY, ScoreOptionEnums.GREAT);
      saveToStorage(NEW_STATUS_FILTER_KEY, StatusOptionsEnums.ALL);
      saveToStorage(SALES_LEAD_STATUS_KEY, SalesLeadStatusEnum.ALL);
      saveToStorage(SIGNAL_TYPE_KEY, SignalTypeEnum.SALES_SIGNAL);
      saveToStorage(LOCATION_FILTER_KEY, []);
    },
    clearAllStoredFilters: (state) => {
      localStorage.removeItem(LOCATION_FILTER_KEY);
      localStorage.removeItem(NEW_STATUS_FILTER_KEY);
      localStorage.removeItem(DURATION_FILTER_KEY);
      localStorage.removeItem(NETWORK_FILTER_KEY);
      localStorage.removeItem(SCORE_FILTER_KEY);
      localStorage.removeItem(SALES_LEAD_STATUS_KEY);
      localStorage.removeItem(SIGNAL_TYPE_KEY);

      state.locationFilter = [];
      state.newStatusFilter = StatusOptionsEnums.ALL;
      state.durationFilter = DurationOptionEnums.ALL;
      state.networkFilter = NetworkOptionEnums.ALL;
      state.scoreFilter = ScoreOptionEnums.GREAT;
      state.salesLeadStatus = SalesLeadStatusEnum.ALL;
      state.signalType = SignalTypeEnum.SALES_SIGNAL;
    },
  },

  selectors: {
    selectFilterState: (state) => state,
    selectDurationFilter: (state) => state.durationFilter,
    selectNetworkFilter: (state) => state.networkFilter,
    selectScoreFilter: (state) => state.scoreFilter,
    selectLocationFilter: (state) => state.locationFilter,
    selectSignalType: (state) => state.signalType,
    selectNewStatusFilter: (state) => state.newStatusFilter,
    selectSalesLeadStatus: (state) => state.salesLeadStatus,
    selectCurrentSalesLeadPage: (state) => state.currentSalesLeadPage,
    selectCrmSortBy: (state) => state.crmSortBy,
    selectCrmSortOrder: (state) => state.crmSortOrder,
    selectSearchQuery: (state) => state.searchQuery,
    selectFilterActiveState: (state) => state.active,
    selectQualifiedLeadViewFilter: (state) => state.qualifiedLeadViewFilter,
    selectLeadFilterOptions: (state) => state.leadFilterOptions,
  },
});

export const {
  setNewStatusFilter,
  setDurationFilter,
  setFilterActiveState,
  setScoreFilter,
  setNetworkFilter,
  setLocationFilter,
  setSearchQuery,
  setSignalType,
  setSalesLeadStatus,
  setSalesLeadPage,
  setCrmSortBy,
  setCrmSortOrder,
  setWatchlistFilter,
  setSmartBuilderCampaignId,
  resetSalesLeadPage,
  resetAllFilters,
  clearAllStoredFilters,
  setQualifiedLeadViewFilter,
  setLeadFilterOptions,
} = filterSlice.actions;

export const {
  selectFilterState,
  selectDurationFilter,
  selectNetworkFilter,
  selectScoreFilter,
  selectLocationFilter,
  selectSignalType,
  selectNewStatusFilter,
  selectSalesLeadStatus,
  selectCurrentSalesLeadPage,
  selectCrmSortBy,
  selectCrmSortOrder,
  selectSearchQuery,
  selectFilterActiveState,
  selectQualifiedLeadViewFilter,
  selectLeadFilterOptions,
} = filterSlice.selectors;

export default filterSlice;
