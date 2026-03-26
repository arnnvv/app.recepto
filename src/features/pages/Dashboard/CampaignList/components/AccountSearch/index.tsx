import React, { useState, useEffect, useRef } from "react";
import { Search, X, AlertCircle } from "lucide-react";
import { useDebounce } from "@app/hooks/debounce";
import { useLazySearchCampaignAccountsQuery, CampaignAccountSearchResult } from "@services/api/backend/campaign";
import Styles from "./index.module.scss";

interface AccountSearchProps {
  companyId: string | null;
  onSearchResultsChange?: (results: CampaignAccountSearchResult[] | null, query: string) => void;
  onSearchingChange?: (isSearching: boolean) => void;
  onSearchErrorChange?: (hasError: boolean) => void;
}

const AccountSearch: React.FC<AccountSearchProps> = ({
  companyId,
  onSearchResultsChange,
  onSearchingChange,
  onSearchErrorChange,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [triggerSearch, { data: searchResults, isLoading: isSearching, isError: isSearchError }] =
    useLazySearchCampaignAccountsQuery();

  // Debounced search function
  const debouncedSearch = useDebounce((query: string) => {
    if (query.trim().length >= 2 && companyId) {
      triggerSearch({ search: query.trim(), companyId });
    } else {
      onSearchResultsChange?.(null, "");
    }
  }, 500);

  // Handle input change
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchQuery(value);
    if (value.trim().length >= 2) {
      debouncedSearch(value);
    } else {
      onSearchResultsChange?.(null, "");
    }
  };

  // Handle clear
  const handleClear = () => {
    setSearchQuery("");
    onSearchResultsChange?.(null, "");
    onSearchErrorChange?.(false);
    inputRef.current?.focus();
  };

  // Handle keyboard events
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setSearchQuery("");
      onSearchResultsChange?.(null, "");
      onSearchErrorChange?.(false);
      inputRef.current?.blur();
    }
  };

  // Notify parent of search results changes
  useEffect(() => {
    if (searchResults) {
      onSearchResultsChange?.(searchResults.data, searchQuery);
    }
  }, [searchResults, searchQuery, onSearchResultsChange]);

  // Notify parent of searching state
  useEffect(() => {
    onSearchingChange?.(isSearching);
  }, [isSearching, onSearchingChange]);

  // Notify parent of error state and sync query when search fails
  useEffect(() => {
    onSearchErrorChange?.(isSearchError);
    if (isSearchError && searchQuery.trim().length >= 2) {
      onSearchResultsChange?.(null, searchQuery);
    }
  }, [isSearchError, searchQuery, onSearchErrorChange, onSearchResultsChange]);

  return (
    <div className={Styles.accountSearch} ref={containerRef}>
      <div className={Styles.accountSearchContainer}>
        <button type="button" className={Styles.accountSearchIconButton} aria-label="Search">
          <Search size={16} color="#667085" />
        </button>
        <input
          ref={inputRef}
          type="text"
          name="search"
          className={Styles.accountSearchInput}
          placeholder="Search Accounts & Contacts..."
          value={searchQuery}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
        />
        <div className={Styles.accountSearchRightActions}>
          {isSearchError && searchQuery.trim().length >= 2 && (
            <div className={Styles.accountSearchErrorNudge} title="Search failed. Please try again.">
              <AlertCircle size={16} />
            </div>
          )}
          {searchQuery && (
            <button
              type="button"
              onClick={handleClear}
              className={Styles.accountSearchClearButton}
              aria-label="Clear search"
            >
              <X size={14} color="#667085" strokeWidth={2} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default AccountSearch;
