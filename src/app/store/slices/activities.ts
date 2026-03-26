import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { Activity } from "@app/types/model/base";

type ActivitiesState = {
  activities: Activity[];
  totalPages: number;
  currentPage: number;
  totalActivities: number;
};

const initialState: ActivitiesState = {
  activities: [],
  totalPages: 1,
  currentPage: 1,
  totalActivities: 0,
};

const activitiesSlice = createSlice({
  name: "activities",
  initialState,
  reducers: {
    setActivities: (state, action: PayloadAction<Activity[]>) => {
      state.activities = action.payload;
    },
    setCurrentPage: (state, action: PayloadAction<number>) => {
      state.currentPage = action.payload;
    },
    setTotalPages: (state, action: PayloadAction<number>) => {
      state.totalPages = action.payload;
    },
    setTotalActivities: (state, action: PayloadAction<number>) => {
      state.totalActivities = action.payload;
    },
    clearActivities: (state) => {
      state.activities = [];
      state.totalActivities = 0;
      state.totalPages = 1;
      state.currentPage = 1;
    },
  },
  selectors: {
    selectActivities: (state) => state.activities,
    selectTotalActivities: (state) => state.totalActivities,
  },
});

export const { setActivities, setCurrentPage, setTotalPages, setTotalActivities, clearActivities } =
  activitiesSlice.actions;

export const { selectActivities, selectTotalActivities } = activitiesSlice.selectors;

export default activitiesSlice;
