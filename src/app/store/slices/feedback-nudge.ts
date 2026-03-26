import { createSlice } from "@reduxjs/toolkit";
import { FEEDBACK_NUDGE_STORAGE_KEY } from "@utils/constants";

const FEEDBACK_GOAL = 5;

type FeedbackNudgeState = {
  feedbackCountToday: number;
  lastFeedbackDate: string;
  nudgeDismissedAt: number | null;
};

const getInitialState = (): FeedbackNudgeState => ({
  feedbackCountToday: 0,
  lastFeedbackDate: new Date().toDateString(),
  nudgeDismissedAt: null,
});

function getStoredState(): FeedbackNudgeState {
  try {
    const raw = localStorage.getItem(FEEDBACK_NUDGE_STORAGE_KEY);
    if (!raw) return getInitialState();
    const parsed = JSON.parse(raw) as FeedbackNudgeState;
    const today = new Date().toDateString();
    if (parsed.lastFeedbackDate !== today) {
      return { ...getInitialState(), lastFeedbackDate: today };
    }
    if (parsed.nudgeDismissedAt !== null) {
      const dismissedDate = new Date(parsed.nudgeDismissedAt).toDateString();
      if (dismissedDate !== today) {
        parsed.nudgeDismissedAt = null;
      }
    }
    return parsed;
  } catch {
    return getInitialState();
  }
}

function persist(state: FeedbackNudgeState) {
  try {
    localStorage.setItem(FEEDBACK_NUDGE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

const feedbackNudgeSlice = createSlice({
  name: "feedbackNudge",
  initialState: getStoredState(),
  reducers: {
    incrementFeedbackCount: (state) => {
      const today = new Date().toDateString();
      if (state.lastFeedbackDate !== today) {
        state.feedbackCountToday = 0;
        state.lastFeedbackDate = today;
      }
      state.feedbackCountToday += 1;
      persist(state);
    },
    dismissNudge: (state) => {
      state.nudgeDismissedAt = Date.now();
      persist(state);
    },
    resetNudgeDismiss: (state) => {
      state.nudgeDismissedAt = null;
      persist(state);
    },
  },
});

export const { incrementFeedbackCount, dismissNudge, resetNudgeDismiss } = feedbackNudgeSlice.actions;
export const FEEDBACK_GOAL_COUNT = FEEDBACK_GOAL;
export default feedbackNudgeSlice;
