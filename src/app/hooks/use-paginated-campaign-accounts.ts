import { useFetchUserQuery } from "@services/api";
import { useLazyGetCampaignAccountsListQuery } from "@services/api/backend/campaign";
import { useAppDispatch, useAppSelector } from "@store";
import { setPriorityPagesReady } from "@store/slices/global-loading";
import {
  clearCampaignAccounts,
  selectCampaignAccountPagesWithHistory,
  selectTotalCampaignAccounts,
  setCampaignAccountsFilter,
  setTotalCampaignAccounts,
  updateCampaignAccountBatch,
} from "@store/slices/campaign-accounts";
import { selectActiveCompany } from "@store/slices/superadmin";
import { useEffect, useMemo, useRef, useState } from "react";
import { useInView } from "react-intersection-observer";

type PaginatedCampaignAccountsProps = {
  campaignId: string;
  searchQuery?: string;
};

const usePaginatedCampaignAccounts = ({ campaignId, searchQuery = "" }: PaginatedCampaignAccountsProps) => {
  const { ref: loadMoreRef, inView } = useInView({
    threshold: 0.1,
  });

  const { data: user } = useFetchUserQuery();
  const [initialPageFetching, setInitialPageFetching] = useState(false);
  const currentPageRef = useRef(1);
  const abortFunctionsRef = useRef<{ [key: number]: () => void }>({});
  const dispatch = useAppDispatch();
  const campaignAccountPages = useAppSelector(selectCampaignAccountPagesWithHistory);
  const activeCompany = useAppSelector(selectActiveCompany);
  const filters = useAppSelector((state) => state.campaignAccountsSlice.present.filters);
  const campaignFilter = useAppSelector((state) => state.campaignFilter);
  const totalAccounts = useAppSelector(selectTotalCampaignAccounts);

  const [fetchCampaignAccounts, { data: campaignAccountBatch, isFetching, isSuccess }] =
    useLazyGetCampaignAccountsListQuery();

  const companyId = useMemo(() => {
    if (user?.company?.id) {
      if (!activeCompany) {
        return user.company.id;
      }
      if (activeCompany.id === user.company.id) {
        return user.company.id;
      }
      return activeCompany.id;
    }
    return activeCompany?.id || null;
  }, [user?.company?.id, activeCompany]);

  const hasMore = useMemo(() => {
    if (campaignAccountBatch) {
      return campaignAccountBatch?.metadata.page < campaignAccountBatch?.metadata.total_page;
    }
    return false;
  }, [campaignAccountBatch]);

  const abortAllRequests = () => {
    Object.values(abortFunctionsRef.current).forEach((abort) => abort());
    abortFunctionsRef.current = {};
  };

  const fetchNextCampaignAccountsPage = () => {
    if (!companyId || !campaignId) return;

    const { abort } = fetchCampaignAccounts(
      {
        campaignId,
        companyId: companyId,
        page: currentPageRef.current,
        searchQuery: searchQuery || filters.searchQuery,
        ...campaignFilter,
      },
      true
    );
    abortFunctionsRef.current[currentPageRef.current] = abort;
    currentPageRef.current += 1;
  };

  const loadInitialPages = async () => {
    if (!companyId || !campaignId) return;

    abortAllRequests();
    currentPageRef.current = 1;
    dispatch(clearCampaignAccounts());
    dispatch(
      setCampaignAccountsFilter({
        campaignId,
        companyId,
        searchQuery,
      })
    );
    setInitialPageFetching(true);
    dispatch(setPriorityPagesReady(false));
    fetchNextCampaignAccountsPage();
  };

  useEffect(() => {
    if (companyId && campaignId) {
      loadInitialPages();
    }

    return () => {
      abortAllRequests();
    };
  }, [
    companyId,
    campaignId,
    searchQuery,
    campaignFilter.campaignContactFilter,
    campaignFilter.campaignLeadStatusFilter,
    campaignFilter.campaignLocationFilter,
    campaignFilter.campaignUserFilter,
  ]);

  useEffect(() => {
    if (campaignAccountBatch) {
      dispatch(updateCampaignAccountBatch(campaignAccountBatch));
      dispatch(setTotalCampaignAccounts(campaignAccountBatch.metadata.total));
      setInitialPageFetching(false);

      if (currentPageRef.current <= 2) {
        dispatch(setPriorityPagesReady(true));
      }
    }
  }, [campaignAccountBatch, dispatch]);

  useEffect(() => {
    if (inView && hasMore && !isFetching) {
      fetchNextCampaignAccountsPage();
    }
  }, [inView, hasMore, isFetching]);

  const isPageLoading = !isSuccess || initialPageFetching;

  return {
    isLoading: isPageLoading,
    hasMore,
    fetchNextCampaignAccountsPage,
    data: campaignAccountPages,
    ref: loadMoreRef,
    accountCounts: totalAccounts,
    currentPage: currentPageRef.current,
    totalPages: campaignAccountBatch?.metadata.total_page ?? 0,
    pageAccountCount: campaignAccountBatch?.metadata.count ?? 0,
  };
};

export default usePaginatedCampaignAccounts;
