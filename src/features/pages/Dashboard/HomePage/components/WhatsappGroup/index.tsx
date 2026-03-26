import { useEffect, useState } from "react";
import WhatsappIcon from "@assets/icons/whatsapp-small.svg";
import { Group } from "@app/types";
import LoadingIcons from "react-loading-icons";
import {
  useFetchGroupsQuery,
  useFetchAllowedGroupsQuery,
  useSetAllowedGroupsMutation,
  useFetchChannelsQuery,
} from "@services/api";
import Avatar from "@components/Avatar";
import Styles from "./index.module.scss";
import { useNavigate } from "react-router-dom";
import { useAppSelector } from "@store";
import { selectWhatsappChannelId, selectWhatsappStatus } from "@store/slices/whatsapp";
import { PlatformStatus } from "@utils/constants/enums";
import ModalWrapper from "@components/Modal";
import SearchIcon from "@assets/icons/search.svg";
import LottieLoader from "@components/LottieLoader";
import Banner from "@components/Banner";
import InformationIcon from "@assets/icons/new/information.svg";
import RefreshIcon from "@assets/icons/new/refresh.svg";
import { track } from "@services/analytics/mixpanel";
import { PlatformEvent } from "@utils/constants/mixpanel-events";
import { selectActiveCompany } from "@store/slices/superadmin";

const WhatsappGroup: React.FC = () => {
  const navigate = useNavigate();

  const whatsappChannelId = useAppSelector(selectWhatsappChannelId) ?? "";
  const whatsappStatus = useAppSelector(selectWhatsappStatus);

  const [selectedGroups, setSelectedGroups] = useState<Set<string>>(new Set());
  const [searchText, setSearchText] = useState<string>("");

  const isWhatsappGroupFetching = whatsappStatus === PlatformStatus.INTEGRATED;
  const activeCompany = useAppSelector(selectActiveCompany);
  const { isSuccess: isChannelsSuccess } = useFetchChannelsQuery(
    { companyId: activeCompany?.id ?? "" },
    {
      skip: !activeCompany?.id,
    }
  );
  const {
    data: groups,
    isFetching: groupsFetching,
    refetch: whatsappGroupRefetch,
  } = useFetchGroupsQuery(
    whatsappChannelId,

    {
      skip: isWhatsappGroupFetching || !whatsappChannelId,
      refetchOnMountOrArgChange: true,
    }
  );

  const { data: allowedGroups, isLoading: allowedGroupsLoading } = useFetchAllowedGroupsQuery(
    { channelId: whatsappChannelId },
    {
      skip: isWhatsappGroupFetching || !whatsappChannelId,
    }
  );

  const [setAllowedGroups, { isLoading: groupsUpdateLoading }] = useSetAllowedGroupsMutation();

  useEffect(() => {
    const handlePopState = () => {
      navigate("/dashboard/", { replace: true });
    };

    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, [navigate]);

  useEffect(() => {
    if (!isChannelsSuccess) {
      return;
    }
    if (
      whatsappStatus === PlatformStatus.INEXISTENT ||
      whatsappStatus === PlatformStatus.INITIAL ||
      whatsappStatus === PlatformStatus.INACTIVE
    ) {
      navigate("/platform/whatsapp", {
        replace: true,
      });
    }
  }, [whatsappStatus]);

  useEffect(() => {
    if (!allowedGroupsLoading && allowedGroups && whatsappStatus !== PlatformStatus.ONGOING) {
      setSelectedGroups(new Set(allowedGroups.map((group) => group.wa_id)));
    }
  }, [allowedGroups, whatsappStatus]);

  useEffect(() => {
    if (whatsappStatus === PlatformStatus.ONGOING && groups) {
      setSelectedGroups((prevSelectedGroups) => {
        const newSelectedGroups = new Set(prevSelectedGroups);
        groups.forEach((group) => {
          if (group.participants > 100) {
            newSelectedGroups.add(group.wa_id);
          }
        });
        return newSelectedGroups;
      });
    }
  }, [whatsappStatus, groups]);

  const handleGroupSelectionToggle = (groupId: string) => {
    const isCurrentlySelected = selectedGroups.has(groupId);
    const group = groups?.find((g) => g.wa_id === groupId);

    track(PlatformEvent.WhatsappGroupAdd, {
      groupId: groupId,
      groupName: group?.name || "",
      action: isCurrentlySelected ? "unselect" : "select",
      participants: group?.participants || 0,
      source: "whatsapp_groups_modal",
    });

    if (selectedGroups.has(groupId)) {
      setSelectedGroups((prevSelectedGroups) => {
        prevSelectedGroups.delete(groupId);
        return new Set(prevSelectedGroups);
      });
    } else {
      setSelectedGroups((prevSelectedGroups) => {
        prevSelectedGroups.add(groupId);
        return new Set(prevSelectedGroups);
      });
    }
  };

  const filterUnselected: Group[] = [];
  const filterSelected: Group[] = [];
  groups?.forEach((group) => {
    if (group.name.toLowerCase().includes(searchText.toLowerCase())) {
      if (selectedGroups.has(group.wa_id)) {
        filterSelected.push(group);
      } else {
        filterUnselected.push(group);
      }
    }
  });
  filterSelected.sort((a, b) => b.participants - a.participants);
  filterUnselected.sort((a, b) => b.participants - a.participants);
  const filteredGroups: Group[] = [...filterSelected, ...filterUnselected];

  const handleGroupAdd = async () => {
    try {
      const selectedGroupsList = groups?.filter((group) => selectedGroups.has(group.wa_id)) ?? [];

      track(PlatformEvent.WhatsappGroupAdd, {
        groupIds: selectedGroupsList.map((g) => g.wa_id),
        groupCount: selectedGroupsList.length,
        totalParticipants: selectedGroupsList.reduce((sum, group) => sum + group.participants, 0),
        source: "whatsapp_groups_submit",
      });

      setSelectedGroups(selectedGroups);
      const selectedGroupsIds = selectedGroupsList.map((group) => group.wa_id);

      await setAllowedGroups({
        groups: selectedGroupsIds,
        channelId: whatsappChannelId,
      });
      navigate("/dashboard/");
    } catch (error) {
      console.error("Error while adding groups", JSON.stringify(error));
    }
  };

  const handleModalClose = () => {
    navigate("/dashboard/", {
      replace: true,
    });
  };

  const isButtonDisabled = groupsFetching || allowedGroupsLoading || groupsUpdateLoading;

  const handleWhatsappGroupsRefresh = () => {
    track(PlatformEvent.WhatsappRefresh, {
      source: "whatsapp_groups_header",
      groupCount: groups?.length || 0,
    });

    whatsappGroupRefetch();
  };

  return (
    <div>
      <ModalWrapper
        className={Styles.whatsappGroupsModalContent}
        title={
          <div className={Styles.whatsappGroupsHeader}>
            <img src={WhatsappIcon} className={Styles.whatsappGroupsHeaderImage} />
            <div className={Styles.whatsappGroupsHeaderText}>
              <div className={Styles.whatsappGroupsHeaderTitle}>Add Groups</div>
              <div className={Styles.whatsappGroupsHeaderSubtitle}>
                which you think might generate relevant leads for you.
              </div>
            </div>
          </div>
        }
        action={
          <div className={Styles.whatsappGroupsHeaderRefresh} onClick={handleWhatsappGroupsRefresh}>
            <img className={Styles.whatsappGroupsHeaderRefreshIcon} src={RefreshIcon} />
            <div className={Styles.whatsappGroupsHeaderRefreshText}>Refresh</div>
          </div>
        }
        footer={
          <>
            <div className={Styles.whatsappGroupsContentFooter}>
              <img className={Styles.whatsappGroupsContentFooterIcon} src={InformationIcon} alt="information-icon" />
              <div className={Styles.whatsappGroupsContentFooterText}>
                Select the WhatsApp groups you want to add. You can search and select multiple groups.
              </div>
            </div>
            <div className={Styles.whatsappGroupsContentButtonList}>
              <button
                onClick={handleGroupAdd}
                disabled={isButtonDisabled}
                className={[
                  Styles.whatsappGroupsContentButton,
                  Styles.whatsappGroupsContentButtonPrimary,
                  isButtonDisabled ? Styles.whatsappGroupsContentButtonDisabled : "",
                ].join(" ")}
              >
                <div className={Styles.whatsappGroupsContentButtonText}>Add Now</div>
                {groupsUpdateLoading && (
                  <LoadingIcons.TailSpin
                    className={Styles.whatsappGroupsContentButtonLoading}
                    stroke="#fff"
                    strokeWidth={4}
                  />
                )}
              </button>
            </div>
          </>
        }
        onClose={handleModalClose}
      >
        <div className={Styles.whatsappGroupsContainer}>
          <div className={Styles.whatsappGroups}>
            <div className={Styles.whatsappGroupsBannerWrapper}>
              <Banner
                title={"Can't see your group?"}
                description={"Try refreshing the page or reconnecting your WhatsApp account."}
                type={"warning"}
              />
            </div>
            <div className={Styles.whatsappGroupsWrapper}>
              <div className={Styles.whatsappGroupsSearch}>
                {selectedGroups.size > 0 && (
                  <div className={Styles.whatsappGroupsSelected}>
                    <div className={Styles.whatsappGroupsSelectedCount}>{selectedGroups.size} selected</div>
                  </div>
                )}
                <div className={Styles.whatsappGroupsSearchBox}>
                  <img src={SearchIcon} alt="search" />
                  <input
                    placeholder="Search"
                    onChange={(event) => setSearchText(event.target.value)}
                    value={searchText}
                  />
                </div>
              </div>
              <div className={Styles.whatsappGroupsContent}>
                <div className={Styles.whatsappGroupsContentGroup}>
                  <div className={Styles.whatsappGroupsContentGroupList}>
                    {!groupsFetching && !allowedGroupsLoading ? (
                      filteredGroups.length !== 0 ? (
                        filteredGroups.map((group, index) => {
                          return (
                            <div key={index} className={Styles.whatsappGroupsContentGroupListItem}>
                              <label className={Styles.whatsappGroupsContentGroupListItemCheckboxContainer}>
                                <input
                                  className={Styles.whatsappGroupsContentGroupListItemCheckbox}
                                  type="checkbox"
                                  onChange={() => handleGroupSelectionToggle(group.wa_id)}
                                  checked={selectedGroups.has(group.wa_id)}
                                />
                                <span className={Styles.whatsappGroupsContentGroupListItemCheckboxCheckmark} />
                              </label>
                              <div className={Styles.whatsappGroupsContentGroupListItemTile}>
                                <Avatar
                                  name={group.name}
                                  src={group.photo_url}
                                  size="md"
                                  className={Styles.whatsappGroupsContentGroupListItemTileImage}
                                />
                                <div className={Styles.whatsappGroupsContentGroupListItemTileTitle}>
                                  <div className={Styles.whatsappGroupsContentGroupListItemTileTitleText}>
                                    {group.name}
                                  </div>
                                  <div className={Styles.whatsappGroupsContentGroupListItemTileTitleCount}>
                                    {group.participants} members
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <div className={Styles.whatsappGroupsContentGroupListEmpty}>
                          No groups found
                          <br />
                        </div>
                      )
                    ) : (
                      <LottieLoader containerHeight="100%" />
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </ModalWrapper>
    </div>
  );
};

export default WhatsappGroup;
