import React, { useState, useMemo } from "react";
import { useLocation } from "react-router-dom";
import Styles from "./index.module.scss";
import OutboxDetailDrawer, { convertUniboxItemToOutboxContact } from "@components/OutboxDetailDrawer";
import UniboxTableShimmer from "./UniboxTableShimmer";
import UniboxSearchBar from "@components/UniboxSearchBar";
import UniboxFilters from "./components/UniboxFilters";
import UniboxTable from "./components/UniboxTable";
import LeadsPopulationPending from "@components/LeadsPopulationPending";
import { useCompanyId } from "@app/hooks/use-company-id";
import { useFetchUserQuery, useGetCompanyPlaysQuery } from "@services/api";
import { useFetchOutreachConfigsQuery } from "@app/services/api/backend";
import type { UniboxItem } from "./types";
import { useUniboxFilters } from "./hooks/useUniboxFilters";
import { useUniboxData } from "./hooks/useUniboxData";
import { PAGE_SIZE } from "./types";

import InboxIcon from "@app/assets/icons/social/checked.png";
import OutboxIcon from "@app/assets/icons/social/send (1).png";

// Re-export for consumers
export type { UniboxItem } from "./types";
export { transformApiDataToUniboxItem, transformOutboxApiDataToUniboxItem, resolvePlayDisplayName } from "./utils";

interface UniboxHeaderProps {
  activeTab: "inbox" | "outbox";
  onTabChange: (tab: "inbox" | "outbox") => void;
  isTabsDisabled: boolean;
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
  onSearch: (query: string) => void;
  showFilters: boolean;
  filters: React.ReactNode;
}

const UniboxHeader: React.FC<UniboxHeaderProps> = ({
  activeTab,
  onTabChange,
  isTabsDisabled,
  searchQuery,
  onSearchQueryChange,
  onSearch,
  showFilters,
  filters,
}) => (
  <div className={Styles.uniboxHeader}>
    <div className={Styles.uniboxHeaderLeft}>
      <div className={Styles.uniboxHeaderTitleRow}>
        <h2 className={Styles.uniboxHeaderTitle}>Unibox</h2>
        <div className={Styles.uniboxTabsContainer}>
          <div className={Styles.uniboxTabs}>
            <button
              className={`${Styles.uniboxTab} ${activeTab === "inbox" ? Styles.uniboxTabActive : ""} ${isTabsDisabled ? Styles.uniboxTabDisabled : ""}`}
              onClick={() => onTabChange("inbox")}
              disabled={isTabsDisabled}
              type="button"
            >
              <img src={InboxIcon} alt="Inbox" className={Styles.uniboxTabIcon} />
              <span className={Styles.uniboxTabText}>Inbox</span>
            </button>
            <button
              className={`${Styles.uniboxTab} ${activeTab === "outbox" ? Styles.uniboxTabActive : ""} ${isTabsDisabled ? Styles.uniboxTabDisabled : ""}`}
              onClick={() => onTabChange("outbox")}
              disabled={isTabsDisabled}
              type="button"
            >
              <img src={OutboxIcon} alt="Outbox" className={Styles.uniboxTabIcon} />
              <span className={Styles.uniboxTabText}>Outbox</span>
            </button>
          </div>
          {isTabsDisabled && <p className={Styles.uniboxSearchMessage}>Search results include both inbox and outbox</p>}
        </div>
      </div>
      <UniboxSearchBar
        value={searchQuery}
        onChange={onSearchQueryChange}
        onSearch={onSearch}
        placeholder="Search names, emails, or phones..."
      />
    </div>
    <div className={Styles.uniboxHeaderRight}>{showFilters && filters}</div>
  </div>
);

const Unibox: React.FC = () => {
  const companyId = useCompanyId();
  const { data: user } = useFetchUserQuery();
  const { state } = useLocation();

  const { data: companyPlays } = useGetCompanyPlaysQuery(
    { companyId: companyId || "", active: true },
    { skip: !companyId }
  );
  const { data: outreachConfigs = [] } = useFetchOutreachConfigsQuery(
    { companyId: companyId ?? "" },
    { skip: !companyId }
  );

  const availablePlays = useMemo(
    () =>
      companyPlays
        ?.flatMap((play) => play.instances?.filter((instance) => instance.is_active) ?? [])
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0)) ?? [],
    [companyPlays]
  );
  const instanceById = useMemo(() => {
    const map = new Map<string, { title: string }>();
    availablePlays.forEach((inst) => map.set(inst.id, { title: inst.title }));
    return map;
  }, [availablePlays]);

  const [activeTab, setActiveTab] = useState<"inbox" | "outbox">("inbox");
  const [activeItem, setActiveItem] = useState<UniboxItem | null>(state ? (state as UniboxItem) : null);

  const { selectedPlay, setSelectedPlay, selectedOutreachConfig, setSelectedOutreachConfig } = useUniboxFilters();

  const data = useUniboxData({
    companyId,
    activeTab,
    selectedPlay,
    selectedOutreachConfig,
  });

  const {
    inboxItems,
    outboxItems,
    searchItems,
    inboxInitialLoading,
    outboxInitialLoading,
    searchInitialLoading,
    isInboxFetching,
    isOutboxFetching,
    isSearchFetching,
    inboxError,
    outboxError,
    searchError,
    inboxHasMore,
    outboxHasMore,
    searchHasMore,
    searchQuery,
    isSearchActive,
    handleSearchQueryChange,
    handleSearch,
    inboxLoadMoreRef,
    outboxLoadMoreRef,
    searchLoadMoreRef,
    fetchSearch,
    searchPageRef,
  } = data;

  const isTabsDisabled = isSearchActive || searchQuery.trim().length > 0;
  const showFilters = (activeTab === "inbox" || activeTab === "outbox") && (!isSearchActive || !searchQuery.trim());

  const handleTabChange = (tab: "inbox" | "outbox") => {
    if (isSearchActive || searchQuery.trim()) return;
    setActiveTab(tab);
    setActiveItem(null);
  };

  const filters = (
    <UniboxFilters
      configs={outreachConfigs}
      plays={availablePlays}
      selectedPlay={selectedPlay}
      selectedOutreachConfig={selectedOutreachConfig}
      onPlayChange={setSelectedPlay}
      onOutreachConfigChange={setSelectedOutreachConfig}
    />
  );

  const header = (
    <UniboxHeader
      activeTab={activeTab}
      onTabChange={handleTabChange}
      isTabsDisabled={isTabsDisabled}
      searchQuery={searchQuery}
      onSearchQueryChange={handleSearchQueryChange}
      onSearch={handleSearch}
      showFilters={showFilters}
      filters={filters}
    />
  );

  const onboardingStatus = user?.company?.onboarding_status;
  const forceLeadsBrewingUI = false;

  if (onboardingStatus === "lead_population_pending" || forceLeadsBrewingUI) {
    return (
      <div className={Styles.unibox}>
        {header}
        <LeadsPopulationPending
          variant="minimal"
          title="Your Plays are Getting Ready"
          description="We're preparing your Unibox. This will be ready once your leads are populated."
        />
      </div>
    );
  }

  const isLoading =
    (activeTab === "inbox" && inboxInitialLoading && !isSearchActive && inboxItems.length === 0 && isInboxFetching) ||
    (activeTab === "outbox" &&
      outboxInitialLoading &&
      !isSearchActive &&
      outboxItems.length === 0 &&
      isOutboxFetching) ||
    (isSearchActive && searchInitialLoading);

  if (isLoading) {
    return (
      <div className={Styles.unibox}>
        {header}
        <div className={Styles.uniboxTableWrapper}>
          <UniboxTableShimmer rows={10} />
        </div>
      </div>
    );
  }

  const hasError =
    (activeTab === "inbox" && inboxError && !isSearchActive) ||
    (activeTab === "outbox" && outboxError && !isSearchActive) ||
    (isSearchActive && searchError);

  if (hasError) {
    return (
      <div className={Styles.unibox}>
        {header}
        <div style={{ padding: "2rem", textAlign: "center", color: "red" }}>
          Error loading conversations. Please try again.
        </div>
      </div>
    );
  }

  const currentItems =
    isSearchActive && searchQuery.trim().length > 0 ? searchItems : activeTab === "inbox" ? inboxItems : outboxItems;

  const canGoUp =
    activeItem &&
    (() => {
      const idx = currentItems.findIndex((i) => i.id === activeItem.id);
      return (
        idx >= 0 &&
        (idx < currentItems.length - 1 ||
          (isSearchActive && searchQuery.trim().length > 0 && searchHasMore && !isSearchFetching))
      );
    })();

  const canGoDown =
    activeItem &&
    (() => {
      const idx = currentItems.findIndex((i) => i.id === activeItem.id);
      return idx > 0;
    })();

  return (
    <>
      <div className={Styles.unibox}>
        {header}
        <div className={Styles.uniboxTableWrapper}>
          {isSearchActive && searchQuery.trim().length > 0 && (
            <>
              {searchInitialLoading ? (
                <UniboxTableShimmer rows={10} />
              ) : searchError ? (
                <div className={Styles.uniboxEmpty}>
                  <h3 className={Styles.uniboxEmptyTitle}>Unable to search</h3>
                  <p className={Styles.uniboxEmptyText}>
                    We couldn&apos;t perform your search right now. Please try again in a moment.
                  </p>
                </div>
              ) : (
                <UniboxTable
                  variant="search"
                  items={searchItems}
                  activeItemId={activeItem?.id ?? null}
                  onRowClick={setActiveItem}
                  loadMoreRef={searchLoadMoreRef}
                  hasMore={searchHasMore}
                  isFetching={isSearchFetching}
                  instanceById={instanceById}
                  showEmptyState
                  searchQuery={searchQuery}
                />
              )}
            </>
          )}

          {searchQuery.trim().length === 0 && activeTab === "inbox" && (
            <UniboxTable
              variant="inbox"
              items={inboxItems}
              activeItemId={activeItem?.id ?? null}
              onRowClick={setActiveItem}
              loadMoreRef={inboxLoadMoreRef}
              hasMore={inboxHasMore}
              isFetching={isInboxFetching}
              instanceById={instanceById}
              showEmptyState={!inboxInitialLoading}
            />
          )}

          {searchQuery.trim().length === 0 && activeTab === "outbox" && (
            <>
              {outboxInitialLoading ? (
                <UniboxTableShimmer rows={10} />
              ) : outboxError ? (
                <div className={Styles.uniboxEmpty}>
                  <h3 className={Styles.uniboxEmptyTitle}>Unable to load outbox</h3>
                  <p className={Styles.uniboxEmptyText}>
                    We couldn&apos;t fetch your outbox activity right now. Please try again in a moment.
                  </p>
                </div>
              ) : (
                <UniboxTable
                  variant="outbox"
                  items={outboxItems}
                  activeItemId={activeItem?.id ?? null}
                  onRowClick={setActiveItem}
                  loadMoreRef={outboxLoadMoreRef}
                  hasMore={outboxHasMore}
                  isFetching={isOutboxFetching}
                  instanceById={instanceById}
                  showEmptyState={!outboxInitialLoading}
                />
              )}
            </>
          )}
        </div>

        {activeItem && (
          <OutboxDetailDrawer
            contact={convertUniboxItemToOutboxContact(activeItem)}
            open={!!activeItem}
            onClose={() => setActiveItem(null)}
            onPageUp={() => {
              if (!activeItem) return;
              const items =
                isSearchActive && searchQuery.trim().length > 0
                  ? searchItems
                  : activeTab === "inbox"
                    ? inboxItems
                    : outboxItems;
              const idx = items.findIndex((i) => i.id === activeItem.id);
              const next = idx >= 0 && idx < items.length - 1 ? items[idx + 1] : null;
              if (next) {
                setActiveItem(next);
              } else if (isSearchActive && searchQuery.trim().length > 0 && searchHasMore && !isSearchFetching) {
                searchPageRef.current += 1;
                fetchSearch({
                  q: searchQuery,
                  company: companyId || undefined,
                  page: searchPageRef.current,
                  limit: PAGE_SIZE,
                  play_id: selectedPlay || undefined,
                  outreach_config_id: selectedOutreachConfig || undefined,
                });
              }
            }}
            onPageDown={() => {
              if (!activeItem) return;
              const items =
                isSearchActive && searchQuery.trim().length > 0
                  ? searchItems
                  : activeTab === "inbox"
                    ? inboxItems
                    : outboxItems;
              const idx = items.findIndex((i) => i.id === activeItem.id);
              const prev = idx > 0 ? items[idx - 1] : null;
              if (prev) setActiveItem(prev);
            }}
            canGoUp={!!canGoUp}
            canGoDown={!!canGoDown}
            leadShortCode={activeItem.leadShortCode}
            threadId={activeItem.id}
          />
        )}
      </div>
    </>
  );
};

export default Unibox;
