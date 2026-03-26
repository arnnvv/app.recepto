import { SlackPlatformChannel, SlackWorkspace } from "@app/types";
import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { Platform, PlatformStatus } from "@utils/constants/enums";

export type SlackState = {
  id: string;
  state: PlatformStatus;
  type: Platform.SLACK;
  cookie: string;
  access_token: string;
  workspace: SlackWorkspace;
  all_platform_channels: SlackPlatformChannel[];
  allowed_platform_channels: SlackPlatformChannel[];
  actived?: boolean; // actived is set to true when createSlackSession is called once channel is inactive and cookie is available and reset to false whenever state changes
  // leads: number; // for sources card
};

type SlackStoreState = SlackState[];

const initialSlackState: SlackStoreState = [];

const slackSlice = createSlice({
  name: "slack",
  initialState: initialSlackState,
  reducers: {
    updateSlackChannel: (state, action: PayloadAction<SlackState>) => {
      for (const slack of state) {
        if (slack.id === action.payload.id) {
          Object.assign(slack, action.payload);
          return;
        }
      }
      state.push(action.payload);
    },
    createSlackChannels: (state, action: PayloadAction<SlackState[]>) => {
      while (state.length > 0) {
        state.pop();
      }
      for (const slack of action.payload) {
        state.push(slack);
      }
    },
    updateStatus: (state, action: PayloadAction<Pick<SlackState, "id" | "state">>) => {
      const index = state.findIndex((slack) => slack.id === action.payload.id);
      if (index !== -1 && state[index].state !== action.payload.state) {
        state[index].state = action.payload.state;
        state[index].actived = false;
      }
    },
    updateActivationStatus: (state, action: PayloadAction<Pick<SlackState, "id" | "actived">>) => {
      const index = state.findIndex((slack) => slack.id === action.payload.id);
      if (index !== -1) {
        state[index].actived = action.payload.actived;
        state[index].state = action.payload.actived ? PlatformStatus.ACTIVE : PlatformStatus.INACTIVE;
      }
    },
  },

  selectors: {
    selectSlackStatus: (slackState) => {
      const isActive = slackState.some((slack) => {
        return slack.state === PlatformStatus.ACTIVE;
      });

      if (isActive) {
        return PlatformStatus.ACTIVE;
      }

      const isIntegrated = slackState.some((slack) => {
        return slack.state === PlatformStatus.INTEGRATED;
      });

      if (isIntegrated) {
        return PlatformStatus.INTEGRATED;
      }

      const isOngoing = slackState.some((slack) => {
        return slack.state === PlatformStatus.ONGOING;
      });

      if (isOngoing) {
        return PlatformStatus.ONGOING;
      }

      const isInitial = slackState.some((slack) => {
        return slack.state === PlatformStatus.INITIAL;
      });

      if (isInitial) {
        return PlatformStatus.INITIAL;
      }

      if (slackState.length > 0) return PlatformStatus.INACTIVE;

      return PlatformStatus.INEXISTENT;
    },
    selectIsSlackOngoing: (slackState) => {
      return slackState.some((slack) => {
        return slack.state === PlatformStatus.ONGOING || slack.state === PlatformStatus.INITIAL;
      });
    },
  },
});

export const { createSlackChannels, updateSlackChannel, updateStatus, updateActivationStatus } = slackSlice.actions;

export const { selectSlackStatus, selectIsSlackOngoing } = slackSlice.selectors;

export default slackSlice;
