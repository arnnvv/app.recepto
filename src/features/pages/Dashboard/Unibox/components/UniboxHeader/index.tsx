import React from "react";
import UniboxSearchBar from "@components/UniboxSearchBar";
import Styles from "../../index.module.scss";

import InboxIcon from "@app/assets/icons/social/checked.png";
import OutboxIcon from "@app/assets/icons/social/send (1).png";

export interface UniboxHeaderProps {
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

export default UniboxHeader;
