import { SlackPlatformChannel, SlackWorkspaceLoginInformationResponse, SlackWorkspaceWithChannels } from "@app/types";
import { createSlice, PayloadAction, createSelector } from "@reduxjs/toolkit";

export enum SlackPlatformStateEnum {
  CONNECTING = "connecting",
  LOGGING_IN = "logging_in",
  IDLE = "idle",
}

export type SlackPlatformState = {
  state: SlackPlatformStateEnum;
  cookie?: string;
  workspaces: SlackWorkspaceWithChannels[];
  selectedWorkspaces: Record<string, string[]>;
};

const initialSlackExtensionState: SlackPlatformState = {
  state: SlackPlatformStateEnum.IDLE,
  workspaces: [],
  selectedWorkspaces: {},
};

const getWorkspaceAllowedChannels = (workspace: SlackWorkspaceWithChannels) => {
  return workspace.channel_created
    ? workspace.allowed_platform_channels.map((channel) => channel.channel_id)
    : workspace.all_platform_channels.map((channel) => channel.channel_id);
};

const slackPlatformSlice = createSlice({
  name: "slackExtension",
  initialState: initialSlackExtensionState,
  reducers: {
    updateWorkspaces: (state, action: PayloadAction<SlackWorkspaceWithChannels[]>) => {
      for (const workspace of action.payload) {
        const workspaceIndex = state.workspaces.findIndex(
          (existingWorkspace) => existingWorkspace.workspace.workspace_id === workspace.workspace.workspace_id
        );
        if (workspaceIndex !== -1) {
          const isExpired = state.workspaces[workspaceIndex].workspace.is_expired && !workspace.workspace.is_logged_in;

          const updateWorkspace = {
            ...workspace,
            workspace: {
              ...workspace.workspace,
              is_expired: isExpired,
            },
          };
          state.workspaces[workspaceIndex] = updateWorkspace;
        } else {
          state.workspaces.push(workspace);
        }
      }
    },
    clearExpiredState: (state) => {
      for (const workspace of state.workspaces) {
        workspace.workspace.is_expired = false;
      }
    },
    updateSelectedWorkspaces: (state, action: PayloadAction<SlackWorkspaceWithChannels[]>) => {
      for (const workspace of action.payload) {
        state.selectedWorkspaces[workspace.workspace.workspace_id] = getWorkspaceAllowedChannels(workspace);
      }
    },
    removeSelectedWorkspace: (state, action: PayloadAction<string[]>) => {
      for (const workspaceId of action.payload) {
        delete state.selectedWorkspaces[workspaceId];
      }
    },
    updateSlackPlatformCookie: (state, action: PayloadAction<string>) => {
      state.cookie = action.payload;
    },
    toggleSelectedWorkspace: (state, action: PayloadAction<string>) => {
      const workspaceId = action.payload;
      if (state.selectedWorkspaces[workspaceId]) {
        delete state.selectedWorkspaces[workspaceId];
      } else {
        const workspace = state.workspaces.find((workspace) => workspace.workspace.workspace_id === workspaceId);
        if (workspace) {
          state.selectedWorkspaces[workspaceId] = getWorkspaceAllowedChannels(workspace);
        }
      }
    },
    updateSelectedWorkspaceChannels: (
      state,
      action: PayloadAction<{
        workspaceId: string;
        channels: SlackPlatformChannel[];
      }>
    ) => {
      const workspaceId = action.payload.workspaceId;
      const channelsList = action.payload.channels.map((channel) => channel.channel_id);
      state.selectedWorkspaces[workspaceId] = channelsList;
    },
    toggleSelectedWorkspaceChannel: (
      state,
      action: PayloadAction<{
        workspaceId: string;
        channelId: string;
      }>
    ) => {
      const workspaceId = action.payload.workspaceId;
      const channelId = action.payload.channelId;

      const channelIndex = state.selectedWorkspaces[workspaceId]?.indexOf(channelId);

      if (channelIndex != null && channelIndex !== -1) {
        state.selectedWorkspaces[workspaceId]?.splice(channelIndex, 1);
      } else {
        if (state.selectedWorkspaces[workspaceId]) {
          state.selectedWorkspaces[workspaceId].push(channelId);
        } else {
          state.selectedWorkspaces[workspaceId] = [channelId];
        }
      }
    },

    updateSlackLoginInformation: (state, action: PayloadAction<SlackWorkspaceLoginInformationResponse[]>) => {
      for (const workspace of action.payload) {
        const workspaceId = workspace.workspace_id;
        const workspaceIndex = state.workspaces.findIndex(
          (workspace) => workspace.workspace.workspace_id === workspaceId
        );
        if (workspaceIndex !== -1) {
          state.workspaces[workspaceIndex].workspace.is_expired = workspace.is_expired;
          state.workspaces[workspaceIndex].workspace.is_logged_in = workspace.is_logged_in;
        }
      }
    },
    updateSlackPlatformState: (state, action: PayloadAction<SlackPlatformStateEnum>) => {
      state.state = action.payload;
    },
  },

  selectors: {
    selectSelectedExpiredWorkspaces: createSelector(
      (state: SlackPlatformState) => state.workspaces,
      (state: SlackPlatformState) => state.selectedWorkspaces,
      (workspaces, selectedWorkspaces) => {
        return workspaces.filter(
          (workspace) =>
            workspace.workspace.is_expired && Object.keys(selectedWorkspaces).includes(workspace.workspace.workspace_id)
        );
      }
    ),
    selectSlackPlatformState: (state: SlackPlatformState) => state.state,
    selectSlackPlatformWorkspaces: (state: SlackPlatformState) => state.workspaces,
    selectSlackPlatformSelectedWorkspaces: (state: SlackPlatformState) => state.selectedWorkspaces,
    selectSlackPlatformCookie: (state: SlackPlatformState) => state.cookie,
  },
});

export const {
  updateWorkspaces,
  clearExpiredState,
  updateSelectedWorkspaces,
  removeSelectedWorkspace,
  toggleSelectedWorkspace,
  updateSelectedWorkspaceChannels,
  toggleSelectedWorkspaceChannel,
  updateSlackLoginInformation,
  updateSlackPlatformState,
  updateSlackPlatformCookie,
} = slackPlatformSlice.actions;

export const {
  selectSelectedExpiredWorkspaces,
  selectSlackPlatformState,
  selectSlackPlatformWorkspaces,
  selectSlackPlatformSelectedWorkspaces,
  selectSlackPlatformCookie,
} = slackPlatformSlice.selectors;

export default slackPlatformSlice;
