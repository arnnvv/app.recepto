import { createContext, PropsWithChildren, useContext } from "react";

import { SlackWorkspaceLoginInformation, SlackLoginResponseData, SlackWorkspaceWithChannels } from "@app/types";

import { useLoginExtensionSlackMutation, useCreateSlackChannelMutation } from "@services/api";
import { useAppDispatch, useAppSelector } from "@store";
import {
  updateSlackPlatformState,
  SlackPlatformStateEnum,
  updateSlackPlatformCookie,
  updateSlackLoginInformation,
  removeSelectedWorkspace,
  selectSlackPlatformSelectedWorkspaces,
  selectSlackPlatformWorkspaces,
  selectSlackPlatformCookie,
} from "@store/slices/slack-platform";

type SlackConnectionContextType = {
  connectSlack?: (ignoreExpired?: boolean) => void;
};

const defaultValue: SlackConnectionContextType = {};

const SlackConnectionContext = createContext<SlackConnectionContextType>(defaultValue);

export const useSlackPlatformConnection = () => {
  return useContext(SlackConnectionContext);
};

const SlackPlatformConnectionProvider: React.FC<PropsWithChildren<Record<never, never>>> = ({ children }) => {
  // handle slack login error
  const [loginSlack] = useLoginExtensionSlackMutation();

  // handle slack channel creation error
  const [createChannel] = useCreateSlackChannelMutation();

  const dispatch = useAppDispatch();

  const selectedWorkspaces = useAppSelector(selectSlackPlatformSelectedWorkspaces);
  const workspaces = useAppSelector(selectSlackPlatformWorkspaces);
  const slackPlatformCookie = useAppSelector(selectSlackPlatformCookie);

  const getSelectedWorkspacesList = (selectedWorkspacesMap: Record<string, string[]>) => {
    return workspaces.filter((workspace) =>
      Object.keys(selectedWorkspacesMap).includes(workspace.workspace.workspace_id)
    );
  };

  const getSelectedWorkspacesMap = (ignoreExpired: boolean = false) => {
    const selectedWorkspacesMap: Record<string, string[]> = {};
    const removedSelectedWorkspaces: Record<string, string[]> = {};
    Object.entries(selectedWorkspaces).forEach(([key, value]) => {
      const workspaceIndex = workspaces.findIndex((workspace) => workspace.workspace.workspace_id === key);
      if (workspaceIndex !== -1) {
        const workspace = workspaces[workspaceIndex];
        if (!ignoreExpired || !workspace.workspace.is_expired) {
          selectedWorkspacesMap[key] = value;
        } else {
          removedSelectedWorkspaces[key] = value;
        }
      }
    });
    return { selectedWorkspacesMap, removedSelectedWorkspaces };
  };

  const handleCreateSlackChannel = async (
    selectedWorkspacesMap: Record<string, string[]>,
    selectedWorkspacesList: SlackWorkspaceWithChannels[]
  ) => {
    dispatch(updateSlackPlatformState(SlackPlatformStateEnum.CONNECTING));

    try {
      await createChannel({
        cookie: slackPlatformCookie ?? "",
        workspaces: selectedWorkspacesList.map((workspace) => ({
          is_logged_in: workspace.workspace.is_logged_in,
          is_expired: workspace.workspace.is_expired,
          workspace_id: workspace.workspace.workspace_id,
          name: workspace.workspace.name,
          photo_url: workspace.workspace.photo_url || "",
          member_count: workspace.workspace.member_count,
        })),
        allowed_platform_channels: selectedWorkspacesMap,
      }).unwrap();
      handleSlackChannelCreateResponse();
    } catch (error) {
      console.error("error in creating channel", JSON.stringify(error));
    }
  };

  const handleSlackConnect = async (ignoreExpired: boolean = false) => {
    const { selectedWorkspacesMap, removedSelectedWorkspaces } = getSelectedWorkspacesMap(ignoreExpired);
    const selectedWorkspacesList = getSelectedWorkspacesList(selectedWorkspacesMap);

    dispatch(removeSelectedWorkspace(Object.keys(removedSelectedWorkspaces)));

    const loggedOutWorkspacesLoginInfo = selectedWorkspacesList.reduce((acc, workspace) => {
      if (!workspace.workspace.is_logged_in && workspace.workspace.login_link) {
        acc.push({
          workspace_id: workspace.workspace.workspace_id,
          login_link: workspace.workspace.login_link,
        });
      }
      return acc;
    }, [] as SlackWorkspaceLoginInformation[]);

    if (loggedOutWorkspacesLoginInfo.length > 0) {
      dispatch(updateSlackPlatformState(SlackPlatformStateEnum.LOGGING_IN));
      try {
        const loginResponse = await loginSlack(loggedOutWorkspacesLoginInfo).unwrap();
        if (loginResponse != null) {
          handleSlackLoginInResponse(selectedWorkspacesMap, selectedWorkspacesList, loginResponse, ignoreExpired);
        }
      } catch (error) {
        console.error("error in logging in", JSON.stringify(error));
      }
    } else {
      handleCreateSlackChannel(selectedWorkspacesMap, selectedWorkspacesList);
    }
  };

  const handleSlackLoginInResponse = async (
    selectedWorkspacesMap: Record<string, string[]>,
    selectedWorkspacesList: SlackWorkspaceWithChannels[],
    loginResponse: SlackLoginResponseData,
    ignoreExpired: boolean = false
  ) => {
    const cookie = loginResponse.cookie;

    if (cookie != null) {
      dispatch(updateSlackPlatformCookie(cookie));
    }

    dispatch(updateSlackLoginInformation(loginResponse.information));

    const expiredWorkspacesLength =
      loginResponse?.information.filter((info) => {
        return info.is_expired;
      }).length ?? 0;

    if (expiredWorkspacesLength === 0 || ignoreExpired) {
      handleCreateSlackChannel(selectedWorkspacesMap, selectedWorkspacesList);
    } else {
      dispatch(updateSlackPlatformState(SlackPlatformStateEnum.IDLE));
    }
  };

  const handleSlackChannelCreateResponse = async () => {
    dispatch(updateSlackPlatformState(SlackPlatformStateEnum.IDLE));
  };

  return (
    <>
      <SlackConnectionContext.Provider
        value={{
          connectSlack: handleSlackConnect,
        }}
      >
        {children}
      </SlackConnectionContext.Provider>
    </>
  );
};

export default SlackPlatformConnectionProvider;
