import { ColumnDef, Row, RowSelectionState } from "@tanstack/react-table";
import { useState, useEffect, useMemo } from "react";
import CampaignTable from "@features/pages/Dashboard/CampaignList/components/CampaignTable";
import { CampaignAccount } from "@app/types";
import Comments from "@features/pages/Dashboard/Campaign/components/Comments";
import ProfileInfo from "../ProfileInfo";
import Styles from "./index.module.scss";
import ContactCounts from "../ContactsCount";
import usePaginatedCampaignAccounts from "@hooks/use-paginated-campaign-accounts";
import AddedBy from "../AddedBy";
import { useAppDispatch, useAppSelector } from "@store";
import { openLeadSidebar, setActiveLead, closeLeadSidebar } from "@store/slices/lead-sidebar";
import { useLeadsSideBarPage } from "@context/LeadsSideBarPage";
import PeopleCount from "../PeopleCount";
import AvatarGroup from "@components/AvatarGroup";
import CampaignTableShimmer from "@features/pages/Dashboard/CampaignTableShimmer";
import EmptyStateIcon from "@app/assets/icons/new/campaign-list/empty-state.svg";
import CampaignIcon from "@app/assets/icons/new/campaign-list/campaign.svg";
import { useNavigate } from "react-router-dom";
import IndeterminateCheckbox from "@features/pages/Dashboard/Campaign/components/IndeterminateCheckbox";
import CampaignExportFlow from "../CampaignExportFlow";
import {
  setRowSelection,
  addSelectedLeadId,
  removeSelectedLeadId,
  clearSelection,
} from "@store/slices/campaign-export";
import { track } from "@services/analytics/mixpanel";
import { CampaignEvents } from "@utils/constants/mixpanel-events";
import ReactCountryFlag from "react-country-flag";
import { countryCodeMap, SalesLeadStatusEnum, statusItems } from "@utils/constants";
import Tooltip from "@components/Tooltip";
import ColorDropdown from "@components/ColorDropdown";
import { useUpdateSalesLeadMutation, useGetCampaignConfigQuery, useFetchUserQuery } from "@services/api";
import FilterIcon from "@app/assets/icons/new/filter.svg";
import CampaignFilter from "../CampaignFilter";
import { selectCampaignFilterOpen, setCampaignFilterOpen } from "@store/slices/campaign/filter";
import ElegantTabToggle from "../ElegantTabToggle";
import { selectActiveCompany } from "@store/slices/superadmin";
import { getPlayColorScheme } from "@utils/color-scheme";
import { Search, X } from "lucide-react";
import OutboxContactsTable from "@features/pages/Dashboard/OutreachBot/components/InstanceOutboxView/OutboxContactsTable";

type TabType = "accounts" | "conversations";

type CampaignContactsTableProps = {
  campaignId?: string;
  searchQuery?: string;
  type?: string;
};

const CampaignContactsTable = (props: CampaignContactsTableProps) => {
  const { campaignId, searchQuery = "", type } = props;
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { setPageUp, setPageDown } = useLeadsSideBarPage();
  const [activeCampaignAccountIndex, setActiveCampaignAccountIndex] = useState(0);
  const [isWaitingForNextPage, setIsWaitingForNextPage] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>("accounts");
  const [conversationsSearchQuery, setConversationsSearchQuery] = useState("");

  // Clear search query when switching tabs
  useEffect(() => {
    if (activeTab !== "conversations") {
      setConversationsSearchQuery("");
    }
  }, [activeTab]);

  const rowSelection = useAppSelector((state) => state.campaignExportSlice.rowSelection);
  const selectedLeadIds = useAppSelector((state) => state.campaignExportSlice.selectedLeadIds);
  const isFilterOpen = useAppSelector(selectCampaignFilterOpen);

  // Get company ID for fetching campaign config
  const { data: user } = useFetchUserQuery();
  const activeCompany = useAppSelector(selectActiveCompany);
  const companyId =
    user?.company?.id && activeCompany
      ? activeCompany.id === user.company.id
        ? user.company.id
        : activeCompany.id
      : (user?.company?.id ?? activeCompany?.id ?? null);

  // Fetch campaign config data
  const { data: campaignConfigData } = useGetCampaignConfigQuery(
    {
      campaignId: campaignId!,
      companyId: companyId || undefined,
    },
    {
      skip: !campaignId || !companyId,
    }
  );

  const {
    data: campaignAccountPages,
    isLoading: isCampaignAccountsLoading,
    hasMore,
    ref: loadMoreRef,
    fetchNextCampaignAccountsPage,
  } = usePaginatedCampaignAccounts({
    campaignId: campaignId!,
    searchQuery,
  });

  const [updateLeadStatus] = useUpdateSalesLeadMutation();

  const allCampaignAccounts = campaignAccountPages ? (campaignAccountPages.flat() as CampaignAccount[]) : [];

  useEffect(() => {
    return () => {
      dispatch(clearSelection());
    };
  }, [campaignId, dispatch]);

  const handleRowSelectionChange = (
    updaterOrValue: RowSelectionState | ((old: RowSelectionState) => RowSelectionState)
  ) => {
    const newSelection = typeof updaterOrValue === "function" ? updaterOrValue(rowSelection) : updaterOrValue;

    dispatch(setRowSelection(newSelection));

    const isDeselectingAll = Object.keys(newSelection).length === 0;

    if (isDeselectingAll) {
      dispatch(clearSelection());
      track(CampaignEvents.CampaignLeadRowSelected, {
        campaignId,
        action: "deselect_all",
        selectedCount: 0,
      });
    } else {
      Object.keys(newSelection).forEach((rowIndex) => {
        const index = parseInt(rowIndex);
        const account = allCampaignAccounts[index];

        if (account) {
          if (newSelection[rowIndex]) {
            dispatch(addSelectedLeadId(account.lead_id));
          }
        }
      });

      Object.keys(rowSelection).forEach((rowIndex) => {
        if (!newSelection[rowIndex]) {
          const index = parseInt(rowIndex);
          const account = allCampaignAccounts[index];
          if (account) {
            dispatch(removeSelectedLeadId(account.lead_id));
          }
        }
      });

      track(CampaignEvents.CampaignLeadRowSelected, {
        campaignId,
        action: "selection_changed",
        selectedCount: Object.keys(newSelection).length,
      });
    }
  };

  const handleSelectFirstPage = () => {
    if (!campaignAccountPages || campaignAccountPages.length === 0) return;
    const firstPage = campaignAccountPages[0];
    const newSelection: RowSelectionState = {};

    firstPage.forEach((_, index) => {
      newSelection[index] = true;
    });
    handleRowSelectionChange(newSelection);
  };

  const selectedCount = selectedLeadIds.length;

  const conversationCount = allCampaignAccounts.reduce((total, account) => {
    if (!account.cta_overview) return total;
    return (
      total +
      Object.values(account.cta_overview).reduce((accountTotal, overview) => {
        return (
          accountTotal +
          (overview?.emails || 0) +
          (overview?.linkedins || 0) +
          (overview?.phones || 0) +
          (overview?.twitters || 0) +
          (overview?.slacks || 0)
        );
      }, 0)
    );
  }, 0);

  const tabOptions = [
    {
      value: "accounts" as TabType,
      label: "Company Accounts",
      badge: allCampaignAccounts.length > 0 ? allCampaignAccounts.length : undefined,
    },
    {
      value: "conversations" as TabType,
      label: "Outreach Activity",
      badge: conversationCount > 0 ? conversationCount : undefined,
    },
  ];

  const AccountsHeader = () => (
    <div className={Styles.campaignHeader}>
      <span>Accounts</span>
      {selectedCount > 0 && <div className={Styles.campaignAccountsHeaderSelectedCount}>Selected {selectedCount}</div>}
    </div>
  );

  const handleStatusChange = (status: SalesLeadStatusEnum, leadId: string) => {
    updateLeadStatus({
      id: leadId,
      status,
    });
  };

  useEffect(() => {
    if (!isCampaignAccountsLoading && allCampaignAccounts.at(activeCampaignAccountIndex)) {
      const activeLead = allCampaignAccounts.at(activeCampaignAccountIndex);
      if (activeLead) {
        dispatch(
          setActiveLead({
            leadShortCode: activeLead.short_code,
            leadId: activeLead.lead_id,
          })
        );
      }
    }
  }, [allCampaignAccounts, isCampaignAccountsLoading, activeCampaignAccountIndex, dispatch]);

  useEffect(() => {
    if (isWaitingForNextPage && !isCampaignAccountsLoading) {
      const canMoveToNext = allCampaignAccounts.length > activeCampaignAccountIndex;
      if (canMoveToNext) {
        setActiveCampaignAccountIndex((prev) => prev + 1);
        setIsWaitingForNextPage(false);
      }
    }
  }, [isWaitingForNextPage, isCampaignAccountsLoading, allCampaignAccounts.length, activeCampaignAccountIndex]);

  const handleRowClick = (row: CampaignAccount, rowIndex: number) => {
    setActiveCampaignAccountIndex(rowIndex);
    dispatch(
      openLeadSidebar({
        leadShortCode: row.short_code,
        leadId: row.lead_id,
      })
    );
    track(CampaignEvents.CampaignLeadRowClicked, {
      campaignId,
      leadId: row.lead_id,
      leadShortCode: row.short_code,
      rowIndex,
    });
  };

  const handlePageUp = () => {
    if (activeCampaignAccountIndex < allCampaignAccounts.length - 1) {
      setActiveCampaignAccountIndex((prev) => prev + 1);
    } else if (hasMore && !isCampaignAccountsLoading) {
      setIsWaitingForNextPage(true);
      fetchNextCampaignAccountsPage();
    }
  };

  const handlePageDown = () => {
    if (activeCampaignAccountIndex > 0) {
      setActiveCampaignAccountIndex((prev) => prev - 1);
    }
  };

  useEffect(() => {
    setPageUp?.(handlePageUp);
    setPageDown?.(handlePageDown);
  }, [setPageUp, setPageDown, handlePageUp, handlePageDown]);

  useEffect(() => {
    return () => {
      dispatch(closeLeadSidebar());
    };
  }, [dispatch]);

  // Extract campaign data for OutboxContactsTable
  const campaignName = campaignConfigData?.name || "Campaign";
  const playColor = getPlayColorScheme(campaignConfigData?.play?.id ?? campaignId ?? campaignName);

  const handleViewActivity = (contactId: string) => {
    // TODO: Implement view activity functionality if needed
    console.log("View activity for contact:", contactId);
  };

  const columns = useMemo<ColumnDef<CampaignAccount>[]>(() => {
    return [
      {
        id: "select-col",
        header: ({ table }) => (
          <IndeterminateCheckbox
            className="select-all-checkbox-header"
            {...{
              checked: table.getIsAllRowsSelected(),
              indeterminate: table.getIsSomeRowsSelected(),
              onChange: table.getToggleAllRowsSelectedHandler(),
            }}
          />
        ),
        cell: ({ row }) => (
          <div className="select-checkbox-cell">
            <IndeterminateCheckbox
              className="select-checkbox"
              {...{
                checked: row.getIsSelected(),
                disabled: !row.getCanSelect(),
                indeterminate: row.getIsSomeSelected(),
                onChange: row.getToggleSelectedHandler(),
              }}
            />
          </div>
        ),
      },
      {
        accessorKey: "accounts",
        header: AccountsHeader,
        cell: ({ row }) => {
          const accountName =
            row.original.cta_details?.company_details?.name ?? row.original.intent_author?.name ?? "Unknown";
          const accountImageUrl =
            row.original.cta_details?.company_details?.images?.[0] ?? row.original.intent_author?.photo_url;
          return (
            <div className={Styles.generalContainer}>
              <ProfileInfo name={accountName} imageUrl={accountImageUrl} unlockedTime={row.original.created_at} />
            </div>
          );
        },
      },
      {
        accessorKey: "location",
        header: "",
        cell: ({ row }) => {
          const countryCode = countryCodeMap(row.original.country || "");
          return (
            <div className={Styles.generalContainer}>
              {countryCode && (
                <Tooltip
                  content={<div className={Styles.countryFlagTooltip}>{row.original.country}</div>}
                  placement="top"
                >
                  <ReactCountryFlag countryCode={countryCode} svg style={{ width: "20px", height: "15px" }} />
                </Tooltip>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: "addedBy",
        header: "Unlocked by",
        cell: ({ row }) => (
          <div className={Styles.generalContainer}>
            <AddedBy unlockedBy={row.original.unlocked_by?.name} isAutomated={false} />
          </div>
        ),
      },
      {
        accessorKey: "people",
        header: "People",
        cell: ({ row }) => {
          const personas = row.original.cta_details?.personas;
          if (personas?.length) {
            const avatars = personas.map((p) => ({
              name: p.name,
              image: p.images?.[0],
            }));
            return (
              <div className={Styles.generalContainer}>
                <AvatarGroup avatars={avatars} size="xs" />
              </div>
            );
          }
          const ctaOverviewValues = row.original.cta_overview ? Object.values(row.original.cta_overview) : [];
          return (
            <div className={Styles.generalContainer}>
              <PeopleCount count={ctaOverviewValues.length} />
            </div>
          );
        },
      },
      {
        accessorKey: "Contacts",
        header: "Contacts",
        cell: ({ row }) => {
          const ctaOverviewValues = row.original.cta_overview ? Object.values(row.original.cta_overview) : [];
          const ctaOverview = ctaOverviewValues.reduce(
            (acc, overview) => {
              return {
                emails: (acc.emails || 0) + (overview?.emails || 0),
                linkedins: (acc.linkedins || 0) + (overview?.linkedins || 0),
                twitters: (acc.twitters || 0) + (overview?.twitters || 0),
                slacks: (acc.slacks || 0) + (overview?.slacks || 0),
                phones: (acc.phones || 0) + (overview?.phones || 0),
              };
            },
            { emails: 0, linkedins: 0, twitters: 0, slacks: 0, phones: 0 }
          );
          const emailCount = ctaOverview?.emails || 0;
          const linkedinCount = ctaOverview?.linkedins || 0;
          const xCount = ctaOverview?.twitters || 0;
          const othersCount = ctaOverview?.slacks || 0;
          if (emailCount === 0 && linkedinCount === 0 && xCount === 0 && othersCount === 0) {
            return (
              <div className={Styles.generalContainer}>
                <ContactCounts
                  count={0}
                  type="phone"
                  campaignId={campaignId ?? ""}
                  leadId={row.original.lead_id}
                  ctaRequestStatus={row.original.cta_request_status?.email && row.original.cta_request_status?.linkedin}
                  ctaEnrichStatus={row.original.cta_enrich_status?.email && row.original.cta_enrich_status?.linkedin}
                />
              </div>
            );
          }
          return (
            <div
              className={Styles.generalContainer}
              style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.5rem" }}
            >
              <ContactCounts
                count={emailCount}
                type="email"
                campaignId={campaignId ?? ""}
                leadId={row.original.lead_id}
                ctaRequestStatus={row.original.cta_request_status?.email}
                ctaEnrichStatus={row.original.cta_enrich_status?.email}
              />
              <ContactCounts
                count={ctaOverview?.phones || 0}
                type="phone"
                campaignId={campaignId ?? ""}
                leadId={row.original.lead_id}
                ctaRequestStatus={true}
                ctaEnrichStatus="enriched"
              />
              <ContactCounts
                count={linkedinCount}
                type="linkedin"
                campaignId={campaignId ?? ""}
                leadId={row.original.lead_id}
                ctaRequestStatus={row.original.cta_request_status?.linkedin}
                ctaEnrichStatus={row.original.cta_enrich_status?.linkedin}
              />
              <ContactCounts count={xCount} type="x" campaignId={campaignId ?? ""} leadId={row.original.lead_id} />

              <ContactCounts
                count={othersCount}
                type="others"
                campaignId={campaignId ?? ""}
                leadId={row.original.lead_id}
              />
            </div>
          );
        },
      },
      // {
      //   accessorKey: "phone",
      //   header: "Phone",
      //   cell: ({ row }) => {
      //     const ctaOverviewValues = row.original.cta_overview ? Object.values(row.original.cta_overview) : [];
      //     const ctaOverview = ctaOverviewValues.reduce(
      //       (acc, overview) => {
      //         return {
      //           emails: (acc.emails || 0) + (overview?.emails || 0),
      //           linkedins: (acc.linkedins || 0) + (overview?.linkedins || 0),
      //           twitters: (acc.twitters || 0) + (overview?.twitters || 0),
      //           slacks: (acc.slacks || 0) + (overview?.slacks || 0),
      //           phones: (acc.phones || 0) + (overview?.phones || 0),
      //         };
      //       },
      //       { emails: 0, linkedins: 0, twitters: 0, slacks: 0, phones: 0 }
      //     );

      //     return (
      //       <div className={Styles.generalContainer}>
      //         <ContactCounts
      //           count={ctaOverview?.phones || 0}
      //           type="phone"
      //           campaignId={campaignId ?? ""}
      //           leadId={row.original.lead_id}
      //           ctaRequestStatus={row.original.cta_request_status?.phone}
      //           ctaEnrichStatus={row.original.cta_enrich_status?.phone}
      //         />
      //       </div>
      //     );
      //   },
      // },
      {
        accessorKey: "contact_status",
        header: "Contact Status",
        cell: ({ row }: { row: Row<CampaignAccount> }) => (
          <div className={Styles.generalContainer}>
            <ColorDropdown
              key={`contact-status-${row.original.lead_id}`}
              defaultValue={row.original.status}
              items={statusItems}
              onSelect={(item) => {
                handleStatusChange(item.label, row.original.lead_id);
              }}
            />
          </div>
        ),
      },
      {
        accessorKey: "comments",
        header: "Comment",
        cell: ({ row }) => (
          <div className={Styles.generalContainer}>
            <Comments
              key={`comment-${row.original.lead_id}`}
              leadId={row.original.lead_id}
              initialValue={row.original.comments || ""}
            />
          </div>
        ),
      },
    ];
  }, [AccountsHeader, handleStatusChange, campaignId]);

  return (
    <>
      <div className={Styles.campaignAccountsContainerWrapper}>
        <div className={Styles.campaignAccountsContainer}>
          <div className={Styles.campaignAccountsHeader}>
            <div className={Styles.campaignAccountsHeaderTitle}>
              <ElegantTabToggle options={tabOptions} activeValue={activeTab} onChange={setActiveTab} />
            </div>
            <div className={Styles.campaignAccountsHeaderActions}>
              {activeTab === "accounts" && (
                <CampaignExportFlow
                  allCampaignAccounts={allCampaignAccounts}
                  rowSelection={rowSelection}
                  selectedLeadIds={selectedLeadIds}
                  onSelectFirstPage={handleSelectFirstPage}
                />
              )}
              {activeTab === "conversations" && (
                <div className={Styles.campaignAccountsHeaderSearchBar}>
                  <Search size={16} className={Styles.campaignAccountsHeaderSearchBarIcon} />
                  <input
                    type="text"
                    className={Styles.campaignAccountsHeaderSearchBarInput}
                    placeholder="Search contacts..."
                    value={conversationsSearchQuery}
                    onChange={(e) => setConversationsSearchQuery(e.target.value)}
                  />
                  {conversationsSearchQuery && (
                    <button
                      className={Styles.campaignAccountsHeaderSearchBarClose}
                      onClick={() => setConversationsSearchQuery("")}
                      type="button"
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>
              )}
              {activeTab === "accounts" && (
                <div
                  className={[
                    Styles.campaignAccountsHeaderFilterButton,
                    isFilterOpen && Styles.campaignAccountsHeaderFilterButtonActive,
                  ].join(" ")}
                  onClick={() => dispatch(setCampaignFilterOpen(!isFilterOpen))}
                >
                  <img src={FilterIcon} alt="filter" />
                  <span className={Styles.campaignAccountsHeaderFilterButtonText}>
                    {isFilterOpen ? "Hide Filter" : "Show Filter"}
                  </span>
                </div>
              )}
            </div>
          </div>
          {isCampaignAccountsLoading ? (
            <CampaignTableShimmer />
          ) : allCampaignAccounts.length === 0 ? (
            <div className={Styles.emptyState}>
              <img className={Styles.emptyStateIcon} src={EmptyStateIcon} alt="empty state" />

              <div className={Styles.emptyStateContent}>
                <div className={Styles.emptyStateContentText}>
                  <h3 className={Styles.emptyStateContentTextTitle}>No Contacts Yet</h3>
                  <p className={Styles.emptyStateContentTextSubtitle}>
                    Start building your pipeline by adding leads from your feed
                  </p>
                </div>
                <button className={Styles.emptyStatePrimaryButton} onClick={() => navigate("/")}>
                  <img className={Styles.emptyStatePrimaryButtonIcon} src={CampaignIcon} alt="Campaign Icon" />
                  <span className={Styles.emptyStatePrimaryButtonText}>Add Your First Lead</span>
                </button>
              </div>
            </div>
          ) : activeTab === "accounts" ? (
            <CampaignTable
              data={allCampaignAccounts}
              columns={columns}
              handleRowClick={handleRowClick}
              hasMore={hasMore}
              loadMoreRef={loadMoreRef}
              rowSelection={rowSelection}
              onRowSelectionChange={handleRowSelectionChange}
              isCrmCampaign={true}
            />
          ) : campaignId ? (
            <OutboxContactsTable
              campaignId={campaignId}
              instanceId={campaignId}
              instanceName={campaignName}
              instanceDescription={campaignConfigData?.status}
              playColor={playColor}
              playTitle={campaignName}
              onViewActivity={handleViewActivity}
              hideHeaderLeft={true}
              externalSearchQuery={conversationsSearchQuery}
              onSearchQueryChange={setConversationsSearchQuery}
            />
          ) : null}
        </div>

        {isFilterOpen && <CampaignFilter isAutomated={type === "automated"} />}
      </div>
    </>
  );
};

export default CampaignContactsTable;
