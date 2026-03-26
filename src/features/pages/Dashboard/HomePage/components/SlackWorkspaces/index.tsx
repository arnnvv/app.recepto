import { useEffect, useState } from "react";
import SlackIcon from "@assets/icons/slack-small.svg";
// import CrossIcon from "@assets/icons/cross.svg";
import { ExtensionGenericErrorCode, SlackWorkspace, SlackWorkspaceWithChannels } from "@app/types";
import LoadingIcons from "react-loading-icons";
import Avatar from "@components/Avatar";
import Styles from "./index.module.scss";
import { useNavigate } from "react-router-dom";
import SearchIcon from "@assets/icons/search.svg";
import InformationIcon from "@assets/icons/new/information.svg";
import RightBlueArrow from "@assets/icons/right-blue-arrow.svg";
import DownBlueArrow from "@assets/icons/down-blue-arrow.svg";
import RefreshIcon from "@assets/icons/new/refresh.svg";
import WarningIcon from "@assets/icons/new/warning.svg";
import { useFetchAllowedPlatformChannelsQuery, useFetchExtensionSlackWorkspacesQuery } from "@services/api";
import { useAppDispatch, useAppSelector } from "@store";
import { selectSlackStatus } from "@store/slices/slack";
import { PlatformStatus } from "@utils/constants/enums";
import { SLACK_LOGIN_URL } from "@utils/constants";
import ModalWrapper from "@components/Modal";
import Banner from "@components/Banner";
import { ArrowRightLeft } from "lucide-react";
import RippleIcon from "@assets/icons/ripple-logo.svg";
import {
  clearExpiredState,
  selectSelectedExpiredWorkspaces,
  selectSlackPlatformWorkspaces,
  selectSlackPlatformSelectedWorkspaces,
  toggleSelectedWorkspace,
  toggleSelectedWorkspaceChannel,
  updateSelectedWorkspaces,
  updateSlackPlatformCookie,
  updateWorkspaces,
} from "@store/slices/slack-platform";
import { useSlackPlatformConnection } from "@context/SlackPlatformConnection";
import { track } from "@services/analytics/mixpanel";
import { PlatformEvent } from "@utils/constants/mixpanel-events";

const SlackWorkspaces: React.FC = () => {
  const navigate = useNavigate();
  const {
    isFetching: isExtensionSlackFetching,
    isError: isExtensionSlackFetchingError,
    error: extensionSlackFetchingError,
    data: slackFetchResponse,
    refetch: extensionSlackRefetch,
  } = useFetchExtensionSlackWorkspacesQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });

  const dispatch = useAppDispatch();

  const workspacesFromExtension = slackFetchResponse?.workspaces;
  const cookie = slackFetchResponse?.cookie;

  const slackStatus = useAppSelector(selectSlackStatus);

  const [searchText, setSearchText] = useState<string>("");
  const [channelsView, setChannelsView] = useState<string | null>(null);

  const workspaces = useAppSelector(selectSlackPlatformWorkspaces);
  const selectedWorkspaces = useAppSelector(selectSlackPlatformSelectedWorkspaces);

  const expiredWorkspaces = useAppSelector(selectSelectedExpiredWorkspaces);
  const expiredWorkspacesCount = expiredWorkspaces.length;

  const { connectSlack } = useSlackPlatformConnection();

  const {
    data: allowedPlatformChannels,
    isLoading: isAllowedPlatformChannelsLoading,
    isError: isAllowedPlatformChannelsError,
  } = useFetchAllowedPlatformChannelsQuery(undefined, {
    skip: slackStatus === PlatformStatus.INEXISTENT,
    refetchOnMountOrArgChange: true,
  });

  useEffect(() => {
    if (workspacesFromExtension && !isAllowedPlatformChannelsLoading) {
      if (cookie) {
        dispatch(updateSlackPlatformCookie(cookie));
      }

      const allowedPlatformChannelsMap = allowedPlatformChannels?.reduce((acc, allowedPlatformChannel) => {
        acc.set(allowedPlatformChannel.workspace_id, allowedPlatformChannel.allowed_platform_channels);
        return acc;
      }, new Map<string, string[]>());

      let workspacesWithChannels: SlackWorkspaceWithChannels[] = workspacesFromExtension.map((workspace) => {
        const allChannels = workspace.all_platform_channels;

        const channelCreated = allowedPlatformChannelsMap?.has(workspace.workspace.workspace_id) ?? false;

        const allowedChannelsList = allowedPlatformChannelsMap?.get(workspace.workspace.workspace_id) ?? [];

        const allowedChannels = channelCreated
          ? allChannels.filter((channel) => allowedChannelsList.includes(channel.channel_id))
          : [];

        return {
          ...workspace,
          allowed_platform_channels: allowedChannels,
          all_platform_channels: allChannels,
          channel_created: channelCreated,
        };
      });

      dispatch(updateWorkspaces(workspacesWithChannels));

      if (slackStatus !== PlatformStatus.INEXISTENT) {
        workspacesWithChannels = workspacesWithChannels.filter((workspace) => workspace.channel_created);
      }

      dispatch(updateSelectedWorkspaces(workspacesWithChannels));
    }
  }, [workspacesFromExtension, isAllowedPlatformChannelsLoading, allowedPlatformChannels]);

  useEffect(() => {
    if (
      !isExtensionSlackFetching &&
      isExtensionSlackFetchingError &&
      extensionSlackFetchingError === ExtensionGenericErrorCode.UNAVAILABLE
    ) {
      navigate("/platform/slack", { replace: true });
    }
  }, [isExtensionSlackFetchingError, extensionSlackFetchingError, isExtensionSlackFetching]);

  useEffect(() => {
    const handlePopState = () => {
      navigate("/dashboard/slack", { replace: true });
    };

    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, [navigate]);

  const handleWorkspaceSelectionToggle = (workspace: SlackWorkspace) => {
    const isCurrentlySelected = selectedWorkspaces[workspace.workspace_id] !== undefined;
    track(PlatformEvent.SlackWorkspaceToggle, {
      workspaceId: workspace.workspace_id,
      workspaceName: workspace.name,
      action: isCurrentlySelected ? "unselect" : "select",
      source: "slack_workspaces_modal",
    });
    dispatch(toggleSelectedWorkspace(workspace.workspace_id));
    setChannelsView(null);
  };

  const handlePlatformChannelSelectionToggle = (workspace_id: string, platform_channel_id: string) => {
    track(PlatformEvent.SlackChannelToggle, {
      workspaceId: workspace_id,
      channelId: platform_channel_id,
      source: "slack_workspaces_modal",
    });
    dispatch(
      toggleSelectedWorkspaceChannel({
        workspaceId: workspace_id,
        channelId: platform_channel_id,
      })
    );
  };

  const handleModalClose = () => {
    navigate("/dashboard/slack");
  };

  const handleGroupAdd = async (ignoreExpired: boolean = false) => {
    track(PlatformEvent.SlackWorkspaceAdd, {
      source: "slack_workspaces_modal",
      isManual: ignoreExpired,
      existingWorkspaces: workspaces?.length || 0,
    });
    connectSlack?.(ignoreExpired);
    handleModalClose();
  };

  const filterUnselected: SlackWorkspaceWithChannels[] = [];
  const filterSelected: SlackWorkspaceWithChannels[] = [];
  workspaces?.forEach((workspace) => {
    if (workspace.workspace.name.toLowerCase().includes(searchText.toLowerCase())) {
      if (selectedWorkspaces[workspace.workspace.workspace_id]) {
        filterSelected.push(workspace);
      } else {
        filterUnselected.push(workspace);
      }
    }
  });
  const filteredWorkSpaces: SlackWorkspaceWithChannels[] = [...filterSelected, ...filterUnselected];

  const handleSlackWorkspacesRefresh = () => {
    track(PlatformEvent.SlackRefresh, {
      source: "slack_workspaces_header",
      workspaceCount: workspaces?.length || 0,
    });
    dispatch(clearExpiredState());
    extensionSlackRefetch();
  };

  const isButtonDisabled =
    isExtensionSlackFetching ||
    isExtensionSlackFetchingError ||
    isAllowedPlatformChannelsLoading ||
    isAllowedPlatformChannelsError;

  return (
    <div>
      {
        <ModalWrapper
          title={
            <div className={Styles.slackWorkspacesHeader}>
              <img src={SlackIcon} className={Styles.slackWorkspacesHeaderImage} />
              <div className={Styles.slackWorkspacesHeaderText}>
                <div className={Styles.slackWorkspacesHeaderTitle}>Add Workspaces</div>
                <div className={Styles.slackWorkspacesHeaderSubtitle}>
                  which you think might generate relevant leads for you.
                </div>
              </div>
            </div>
          }
          action={
            <div className={Styles.slackWorkspacesHeaderRefresh} onClick={handleSlackWorkspacesRefresh}>
              <img className={Styles.slackWorkspacesHeaderRefreshIcon} src={RefreshIcon} />
              <div className={Styles.slackWorkspacesHeaderRefreshText}>Refresh</div>
            </div>
          }
          footer={
            <div className={Styles.slackWorkspacesContentFooterContainer}>
              <div className={Styles.slackWorkspacesContentFooter}>
                <img className={Styles.slackWorkspacesContentFooterIcon} src={InformationIcon} alt="information-icon" />
                <div className={Styles.slackWorkspacesContentFooterText}>
                  {expiredWorkspacesCount > 0
                    ? "Kindly sign in to your Slack account once, as access to some of your workspaces may no longer be active."
                    : "You might have to login again to some workspaces to select channels"}
                </div>
              </div>
              <div className={Styles.slackWorkspacesContentButtonList}>
                {expiredWorkspacesCount > 0 ? (
                  <>
                    <button
                      onClick={() => handleGroupAdd(true)}
                      disabled={isButtonDisabled}
                      className={[
                        Styles.slackWorkspacesContentButton,
                        Styles.slackWorkspacesContentButtonSecondary,
                        isButtonDisabled ? Styles.slackWorkspacesContentButtonDisabled : "",
                      ].join(" ")}
                    >
                      <div className={Styles.slackWorkspacesContentButtonText}>Add Accessible Workspaces</div>
                    </button>
                    <a
                      href={SLACK_LOGIN_URL}
                      target="_blank"
                      rel="noreferrer noopener"
                      className={[
                        Styles.slackWorkspacesContentButton,
                        Styles.slackWorkspacesContentButtonPrimary,
                        isButtonDisabled ? Styles.slackWorkspacesContentButtonDisabled : "",
                      ].join(" ")}
                      onClick={() => {
                        track(PlatformEvent.SlackLoginClicked, {
                          source: "slack_workspaces_modal",
                          expiredWorkspacesCount: expiredWorkspacesCount,
                        });
                      }}
                    >
                      <div className={Styles.slackWorkspacesContentButtonText}>Sign in & continue</div>
                    </a>
                  </>
                ) : (
                  <button
                    onClick={() => handleGroupAdd()}
                    disabled={isButtonDisabled}
                    className={[
                      Styles.slackWorkspacesContentButton,
                      Styles.slackWorkspacesContentButtonPrimary,
                      isButtonDisabled ? Styles.slackWorkspacesContentButtonDisabled : "",
                    ].join(" ")}
                  >
                    <div className={Styles.slackWorkspacesContentButtonText}>Add Now</div>
                  </button>
                )}
              </div>
            </div>
          }
          onClose={handleModalClose}
        >
          <div className={Styles.slackWorkspacesContainer}>
            <div className={Styles.slackWorkspaces}>
              <Banner
                title={"Can't see your workspace?"}
                description={
                  <div className={Styles.bannerDescription}>
                    A login to your email account may be required to fetch it's corresponding workspaces.
                    <a
                      href={SLACK_LOGIN_URL}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => {
                        track(PlatformEvent.SlackLoginClicked, {
                          source: "slack_workspaces_banner",
                        });
                      }}
                    >
                      <img src={SlackIcon} alt="slack" />
                      Login
                    </a>
                  </div>
                }
                type={"info"}
              />
              <div className={Styles.slackWorkspacesSearch}>
                {Object.keys(selectedWorkspaces).length > 0 && (
                  <div className={Styles.slackWorkspacesSelected}>
                    <div className={Styles.slackWorkspacesSelectedCount}>
                      {Object.keys(selectedWorkspaces).length} selected
                    </div>
                  </div>
                )}
                <div className={Styles.slackWorkspacesSearchBox}>
                  <img src={SearchIcon} alt="search" />
                  <input
                    placeholder="Search"
                    onChange={(event) => setSearchText(event.target.value)}
                    value={searchText}
                  />
                </div>
              </div>
              <div className={Styles.slackWorkspacesContent}>
                <div className={Styles.slackWorkspacesContentGroup}>
                  {!isExtensionSlackFetchingError ? (
                    <div className={Styles.slackWorkspacesContentGroupList}>
                      {!isExtensionSlackFetching && !isAllowedPlatformChannelsLoading ? (
                        filteredWorkSpaces.length !== 0 ? (
                          filteredWorkSpaces.map((workspace, index) => {
                            const isSelectedWorkspace =
                              selectedWorkspaces[workspace.workspace.workspace_id] !== undefined;
                            return (
                              <div key={index} className={Styles.slackWorkspacesContentGroupListItem}>
                                <label className={Styles.slackWorkspacesContentGroupListItemCheckboxContainer}>
                                  <input
                                    className={Styles.slackWorkspacesContentGroupListItemCheckbox}
                                    type="checkbox"
                                    onChange={() => handleWorkspaceSelectionToggle(workspace.workspace)}
                                    checked={selectedWorkspaces[workspace.workspace.workspace_id] !== undefined}
                                  />
                                  <span className={Styles.slackWorkspacesContentGroupListItemCheckboxCheckmark} />
                                </label>
                                <div className={Styles.slackWorkspacesContentGroupListItemTile}>
                                  <Avatar
                                    name={workspace.workspace.name}
                                    src={workspace.workspace.photo_url}
                                    size="md"
                                    className={Styles.slackWorkspacesContentGroupListItemTileImage}
                                  />
                                  <div className={Styles.slackWorkspacesContentGroupListItemTileTitle}>
                                    <div className={Styles.slackWorkspacesContentGroupListItemTileTitleText}>
                                      {workspace.workspace.name}
                                    </div>
                                    <div className={Styles.slackWorkspacesContentGroupListItemTileTitleCount}>
                                      {workspace.workspace.member_count} members
                                    </div>
                                  </div>
                                  {isSelectedWorkspace &&
                                    (workspace.workspace.is_expired ? (
                                      <div className={Styles.slackWorkspacesContentGroupListItemTileExpired}>
                                        <img
                                          className={Styles.slackWorkspacesContentGroupListItemTileExpiredIcon}
                                          src={WarningIcon}
                                          alt="warning"
                                        />
                                        <p className={Styles.slackWorkspacesContentGroupListItemTileExpiredText}>
                                          Slack Sign in Required
                                        </p>
                                      </div>
                                    ) : !workspace.workspace.is_logged_in ? (
                                      <div className={Styles.slackWorkspacesContentGroupListItemTileLoggedOut}>
                                        Login & then select channels
                                      </div>
                                    ) : (
                                      <div className={Styles.slackWorkspacesContentGroupListItemTileView}>
                                        <div
                                          className={Styles.slackWorkspacesContentGroupListItemTileViewCount}
                                          onClick={() =>
                                            setChannelsView(
                                              channelsView === workspace.workspace.workspace_id
                                                ? null
                                                : workspace.workspace.workspace_id
                                            )
                                          }
                                        >
                                          {selectedWorkspaces[workspace.workspace.workspace_id].length} Channels
                                          selected
                                          <img
                                            src={
                                              channelsView == workspace.workspace.workspace_id
                                                ? DownBlueArrow
                                                : RightBlueArrow
                                            }
                                            alt="view"
                                          />
                                        </div>
                                      </div>
                                    ))}
                                </div>
                                {isSelectedWorkspace && channelsView === workspace.workspace.workspace_id && (
                                  <>
                                    {/* Necessary Empty Div */}
                                    <div />
                                    <div className={Styles.slackWorkspacesContentGroupListItemTileChannels}>
                                      {workspace.all_platform_channels.map((channel) => (
                                        <div
                                          key={channel.channel_id}
                                          className={Styles.slackWorkspacesContentGroupListItemTileChannelsItem}
                                        >
                                          <label
                                            className={Styles.slackWorkspacesContentGroupListItemCheckboxContainer}
                                          >
                                            <input
                                              className={Styles.slackWorkspacesContentGroupListItemCheckbox}
                                              type="checkbox"
                                              onChange={() => {
                                                handlePlatformChannelSelectionToggle(
                                                  workspace.workspace.workspace_id,
                                                  channel.channel_id
                                                );
                                              }}
                                              checked={selectedWorkspaces[workspace.workspace.workspace_id].includes(
                                                channel.channel_id
                                              )}
                                            />
                                            <span
                                              className={Styles.slackWorkspacesContentGroupListItemCheckboxCheckmark}
                                            />
                                          </label>
                                          <span>#{channel.name}</span>
                                        </div>
                                      ))}
                                    </div>
                                  </>
                                )}
                              </div>
                            );
                          })
                        ) : (
                          <div className={Styles.slackWorkspacesContentGroupListEmpty}>
                            No Workspace found or you are not logged in to{" "}
                            <a
                              className={Styles.slackWorkspacesContentGroupListEmptyLink}
                              target="_blank"
                              rel="noreferrer"
                              href={SLACK_LOGIN_URL}
                            >
                              Slack.com
                            </a>
                            <br />
                          </div>
                        )
                      ) : (
                        <LoadingIcons.Rings
                          className={Styles.slackWorkspacesContentGroupListLoading}
                          stroke="#98ff98"
                          strokeWidth={3}
                        />
                      )}
                    </div>
                  ) : (
                    <div className={Styles.slackWorkspacesContentGroupListEmpty}>
                      <div className={Styles.slackWorkspacesContentGroupListEmptyTop}>
                        <img src={RippleIcon} alt="" />
                        <ArrowRightLeft />
                        <img src={SlackIcon} alt="" />
                      </div>
                      <div className={Styles.slackWorkspacesContentGroupListEmptyMessage}>
                        Couldn't establish a connection
                      </div>
                      <a
                        className={Styles.slackWorkspacesContentGroupListEmptyLink}
                        target="_blank"
                        rel="noreferrer"
                        href={SLACK_LOGIN_URL}
                      >
                        <img src={SlackIcon} alt="" /> Sign in to Slack
                      </a>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </ModalWrapper>
      }
    </div>
  );
};

export default SlackWorkspaces;
