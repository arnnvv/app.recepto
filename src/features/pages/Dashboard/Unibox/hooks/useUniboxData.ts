import { useEffect, useState, useRef } from "react";
import { useInView } from "react-intersection-observer";
import {
  useLazyFetchUniboxQuery,
  useLazyFetchOutboxProspectsQuery,
  useLazySearchProspectsQuery,
  type UniboxItemResponse,
  type OutboxProspectResponse,
} from "@app/services/api/backend/unibox";
import { PAGE_SIZE } from "../types";
import { transformApiDataToUniboxItem, transformOutboxApiDataToUniboxItem } from "../utils";
import type { UniboxItem } from "../types";

export interface UseUniboxDataParams {
  companyId: string | null;
  activeTab: "inbox" | "outbox";
  selectedPlay: string | undefined;
  selectedOutreachConfig: string | undefined;
}

export interface UseUniboxDataResult {
  inboxItems: UniboxItem[];
  outboxItems: UniboxItem[];
  searchItems: UniboxItem[];
  inboxPages: UniboxItemResponse[][];
  outboxPages: OutboxProspectResponse[][];
  searchPages: OutboxProspectResponse[][];
  inboxInitialLoading: boolean;
  outboxInitialLoading: boolean;
  searchInitialLoading: boolean;
  isInboxFetching: boolean;
  isOutboxFetching: boolean;
  isSearchFetching: boolean;
  inboxError: unknown;
  outboxError: unknown;
  searchError: unknown;
  inboxHasMore: boolean;
  outboxHasMore: boolean;
  searchHasMore: boolean;
  searchQuery: string;
  isSearchActive: boolean;
  handleSearchQueryChange: (query: string) => void;
  handleSearch: (query: string) => void;
  inboxLoadMoreRef: (node?: Element | null) => void;
  outboxLoadMoreRef: (node?: Element | null) => void;
  searchLoadMoreRef: (node?: Element | null) => void;
  inboxInView: boolean;
  outboxInView: boolean;
  searchInView: boolean;
  fetchInbox: (params: {
    page: number;
    limit: number;
    companyId?: string;
    play_id?: string;
    outreach_config_id?: string;
  }) => void;
  fetchOutbox: (params: {
    page: number;
    limit: number;
    companyId?: string;
    play_id?: string;
    outreach_config_id?: string;
  }) => void;
  fetchSearch: (params: {
    q: string;
    company?: string;
    page: number;
    limit: number;
    play_id?: string;
    outreach_config_id?: string;
  }) => void;
  searchPageRef: React.MutableRefObject<number>;
}

export function useUniboxData({
  companyId,
  activeTab,
  selectedPlay,
  selectedOutreachConfig,
}: UseUniboxDataParams): UseUniboxDataResult {
  const [inboxPages, setInboxPages] = useState<UniboxItemResponse[][]>([]);
  const inboxPageRef = useRef(1);
  const [inboxInitialLoading, setInboxInitialLoading] = useState(true);

  const [outboxPages, setOutboxPages] = useState<OutboxProspectResponse[][]>([]);
  const outboxPageRef = useRef(1);
  const [outboxInitialLoading, setOutboxInitialLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchActive, setIsSearchActive] = useState(false);
  const [searchPages, setSearchPages] = useState<OutboxProspectResponse[][]>([]);
  const searchPageRef = useRef(1);
  const [searchInitialLoading, setSearchInitialLoading] = useState(false);
  const currentSearchQueryRef = useRef("");
  const lastSearchCompanyIdRef = useRef<string | null>(null);

  const lastLoadedInboxRef = useRef<{
    playId?: string;
    companyId?: string | null;
    outreachConfigId?: string;
  } | null>(null);
  const lastLoadedOutboxRef = useRef<{
    playId?: string;
    companyId?: string | null;
    outreachConfigId?: string;
  } | null>(null);

  const { ref: inboxLoadMoreRef, inView: inboxInView } = useInView({ threshold: 0.1 });
  const { ref: outboxLoadMoreRef, inView: outboxInView } = useInView({ threshold: 0.1 });
  const { ref: searchLoadMoreRef, inView: searchInView } = useInView({ threshold: 0.1 });

  const [fetchInbox, { data: inboxResponse, isFetching: isInboxFetching, error: inboxError }] =
    useLazyFetchUniboxQuery();
  const [fetchOutbox, { data: outboxResponse, isFetching: isOutboxFetching, error: outboxError }] =
    useLazyFetchOutboxProspectsQuery();
  const [fetchSearch, { data: searchResponse, isFetching: isSearchFetching, error: searchError }] =
    useLazySearchProspectsQuery();

  const fetchInboxParams = {
    page: 1,
    limit: PAGE_SIZE,
    companyId: companyId || undefined,
    play_id: selectedPlay || undefined,
    outreach_config_id: selectedOutreachConfig || undefined,
  };

  const fetchOutboxParams = {
    page: 1,
    limit: PAGE_SIZE,
    companyId: companyId || undefined,
    play_id: selectedPlay || undefined,
    outreach_config_id: selectedOutreachConfig || undefined,
  };

  useEffect(() => {
    if (companyId && lastSearchCompanyIdRef.current !== null && lastSearchCompanyIdRef.current !== companyId) {
      setIsSearchActive(false);
      setSearchPages([]);
      setSearchQuery("");
      currentSearchQueryRef.current = "";
      searchPageRef.current = 1;
      setSearchInitialLoading(false);
    }
    lastSearchCompanyIdRef.current = companyId;
  }, [companyId]);

  useEffect(() => {
    if (!searchQuery.trim() && isSearchActive) {
      setIsSearchActive(false);
      setSearchPages([]);
      searchPageRef.current = 1;
      setSearchInitialLoading(false);
      currentSearchQueryRef.current = "";

      if (activeTab === "inbox") {
        inboxPageRef.current = 1;
        setInboxInitialLoading(true);
        fetchInbox(fetchInboxParams);
      } else if (activeTab === "outbox") {
        outboxPageRef.current = 1;
        setOutboxInitialLoading(true);
        fetchOutbox(fetchOutboxParams);
      }
    }
  }, [
    searchQuery,
    isSearchActive,
    companyId,
    activeTab,
    selectedPlay,
    selectedOutreachConfig,
    fetchInbox,
    fetchOutbox,
  ]);

  useEffect(() => {
    if (activeTab === "inbox" && companyId && (!isSearchActive || !searchQuery.trim())) {
      const lastLoaded = lastLoadedInboxRef.current;
      const playIdChanged = lastLoaded?.playId !== selectedPlay;
      const companyIdChanged = lastLoaded?.companyId !== companyId;
      const outreachConfigIdChanged = lastLoaded?.outreachConfigId !== selectedOutreachConfig;
      const hasExistingData = inboxPages.length > 0;

      if (!hasExistingData || playIdChanged || companyIdChanged || outreachConfigIdChanged) {
        setInboxInitialLoading(true);
        setInboxPages([]);
        inboxPageRef.current = 1;
        fetchInbox(fetchInboxParams);
        lastLoadedInboxRef.current = {
          playId: selectedPlay,
          companyId,
          outreachConfigId: selectedOutreachConfig,
        };
      } else {
        setInboxInitialLoading(false);
      }
    }
  }, [activeTab, companyId, fetchInbox, isSearchActive, searchQuery, selectedPlay, selectedOutreachConfig]);

  useEffect(() => {
    if (activeTab === "outbox" && companyId && (!isSearchActive || !searchQuery.trim())) {
      const lastLoaded = lastLoadedOutboxRef.current;
      const playIdChanged = lastLoaded?.playId !== selectedPlay;
      const companyIdChanged = lastLoaded?.companyId !== companyId;
      const outreachConfigIdChanged = lastLoaded?.outreachConfigId !== selectedOutreachConfig;
      const hasExistingData = outboxPages.length > 0;

      if (!hasExistingData || playIdChanged || companyIdChanged || outreachConfigIdChanged) {
        setOutboxInitialLoading(true);
        setOutboxPages([]);
        outboxPageRef.current = 1;
        fetchOutbox(fetchOutboxParams);
        lastLoadedOutboxRef.current = {
          playId: selectedPlay,
          companyId,
          outreachConfigId: selectedOutreachConfig,
        };
      } else {
        setOutboxInitialLoading(false);
      }
    }
  }, [activeTab, companyId, fetchOutbox, isSearchActive, searchQuery, selectedPlay, selectedOutreachConfig]);

  useEffect(() => {
    if (inboxResponse?.data) {
      setInboxPages((prev) => {
        const pageNum = inboxResponse.metadata.page;
        const newPages = [...prev];
        newPages[pageNum - 1] = inboxResponse.data;
        return newPages;
      });
      setInboxInitialLoading(false);
    }
  }, [inboxResponse]);

  useEffect(() => {
    if (outboxResponse?.data) {
      setOutboxPages((prev) => {
        const pageNum = outboxResponse.metadata.page;
        const newPages = [...prev];
        newPages[pageNum - 1] = outboxResponse.data;
        return newPages;
      });
      setOutboxInitialLoading(false);
    }
  }, [outboxResponse]);

  useEffect(() => {
    if (
      inboxInView &&
      !isInboxFetching &&
      companyId &&
      activeTab === "inbox" &&
      (!isSearchActive || !searchQuery.trim())
    ) {
      const hasMore =
        inboxResponse?.metadata != null ? inboxResponse.metadata.page < inboxResponse.metadata.total_page : false;
      if (hasMore) {
        inboxPageRef.current += 1;
        fetchInbox({
          page: inboxPageRef.current,
          limit: PAGE_SIZE,
          companyId: companyId || undefined,
          play_id: selectedPlay || undefined,
          outreach_config_id: selectedOutreachConfig || undefined,
        });
      }
    }
  }, [
    inboxInView,
    isInboxFetching,
    companyId,
    activeTab,
    inboxResponse,
    fetchInbox,
    isSearchActive,
    searchQuery,
    selectedPlay,
    selectedOutreachConfig,
  ]);

  useEffect(() => {
    if (
      outboxInView &&
      !isOutboxFetching &&
      companyId &&
      activeTab === "outbox" &&
      (!isSearchActive || !searchQuery.trim())
    ) {
      const hasMore =
        outboxResponse?.metadata != null ? outboxResponse.metadata.page < outboxResponse.metadata.total_page : false;
      if (hasMore) {
        outboxPageRef.current += 1;
        fetchOutbox({
          page: outboxPageRef.current,
          limit: PAGE_SIZE,
          companyId: companyId || undefined,
          play_id: selectedPlay || undefined,
          outreach_config_id: selectedOutreachConfig || undefined,
        });
      }
    }
  }, [
    outboxInView,
    isOutboxFetching,
    companyId,
    activeTab,
    outboxResponse,
    fetchOutbox,
    isSearchActive,
    searchQuery,
    selectedPlay,
    selectedOutreachConfig,
  ]);

  useEffect(() => {
    if (searchResponse?.data && isSearchActive) {
      const pageNum = searchResponse.metadata.page;

      setSearchPages((prev) => {
        if (pageNum === 1) return [searchResponse.data];
        const newPages = [...prev];
        newPages[pageNum - 1] = searchResponse.data;
        return newPages;
      });

      if (!isSearchFetching && pageNum === 1) {
        setSearchInitialLoading(false);
      }
    }
  }, [searchResponse, isSearchActive, isSearchFetching]);

  useEffect(() => {
    if (searchInView && !isSearchFetching && companyId && isSearchActive && searchQuery.trim()) {
      const hasMore =
        searchResponse?.metadata != null ? searchResponse.metadata.page < searchResponse.metadata.total_page : false;
      if (hasMore) {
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
    }
  }, [
    searchInView,
    isSearchFetching,
    companyId,
    isSearchActive,
    searchQuery,
    searchResponse,
    fetchSearch,
    selectedPlay,
    selectedOutreachConfig,
  ]);

  const handleSearchQueryChange = (query: string) => {
    setSearchQuery(query);
  };

  const handleSearch = (query: string) => {
    if (!query.trim()) {
      const wasSearchActive = isSearchActive;
      setIsSearchActive(false);
      setSearchPages([]);
      searchPageRef.current = 1;
      setSearchInitialLoading(false);
      currentSearchQueryRef.current = "";
      setSearchQuery("");

      if (wasSearchActive && companyId) {
        if (activeTab === "inbox") {
          setInboxPages([]);
          inboxPageRef.current = 1;
          setInboxInitialLoading(true);
          fetchInbox(fetchInboxParams);
        } else if (activeTab === "outbox") {
          setOutboxPages([]);
          outboxPageRef.current = 1;
          setOutboxInitialLoading(true);
          fetchOutbox(fetchOutboxParams);
        }
      }
      return;
    }

    const trimmedQuery = query.trim();
    if (trimmedQuery === currentSearchQueryRef.current) return;

    currentSearchQueryRef.current = trimmedQuery;
    setIsSearchActive(true);
    setSearchPages([]);
    searchPageRef.current = 1;
    setSearchInitialLoading(true);

    fetchSearch({
      q: trimmedQuery,
      company: companyId || undefined,
      page: 1,
      limit: PAGE_SIZE,
      play_id: selectedPlay || undefined,
      outreach_config_id: selectedOutreachConfig || undefined,
    });
  };

  const inboxItems = inboxPages.flat().map(transformApiDataToUniboxItem);
  const outboxItems = outboxPages.flat().map(transformOutboxApiDataToUniboxItem);
  const searchItems = searchPages.flat().map(transformOutboxApiDataToUniboxItem);

  const inboxHasMore =
    inboxResponse?.metadata != null ? inboxResponse.metadata.page < inboxResponse.metadata.total_page : false;
  const outboxHasMore =
    outboxResponse?.metadata != null ? outboxResponse.metadata.page < outboxResponse.metadata.total_page : false;
  const searchHasMore =
    searchResponse?.metadata != null ? searchResponse.metadata.page < searchResponse.metadata.total_page : false;

  return {
    inboxItems,
    outboxItems,
    searchItems,
    inboxPages,
    outboxPages,
    searchPages,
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
    inboxInView,
    outboxInView,
    searchInView,
    fetchInbox,
    fetchOutbox,
    fetchSearch,
    searchPageRef,
  };
}
